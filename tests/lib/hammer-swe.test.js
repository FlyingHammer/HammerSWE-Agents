'use strict';
const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const api = require('../../scripts/lib/hammer-swe');
const roots = [];
afterEach(() => { for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true }); });
function fixture(edition = process.env.HAMMER_TEST_EDITION || 'codex') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'hammer-swe-')); roots.push(root);
  execFileSync('git', ['init', '-q', root]);
  fs.writeFileSync(path.join(root, 'product.js'), 'module.exports = n => n + 1;\n');
  api.setup(root, { edition, runtimeVersion: 'fixture-1' });
  api.create(root, { id: 'T1', goal: 'Increment an integer', owner: 'Gary', constraints: ['No deployment'], materials: [] });
  return root;
}
const read = root => api.load(root, 'T1');
function event(root, type, extra = {}, actor = { context: 'coordinator', role: 'coordinator' }) {
  const state = read(root);
  return api.act(root, 'T1', { type, edition: state.edition, expectedRevision: state.revision, actor, ...extra });
}
function dispatch(root, role, context) { return event(root, 'dispatch', {}, { role, context }); }
function input(root, name, value) {
  const relative = `.hammer/work/T1/inputs/${name}.json`;
  fs.mkdirSync(path.dirname(path.join(root, relative)), { recursive: true });
  fs.writeFileSync(path.join(root, relative), JSON.stringify(value, null, 2));
  return relative;
}
function requirements() {
  return { goals: ['Increment'], scope: ['Integer input'], exclusions: ['DFS'], assumptions: [], evidence: ['User request'], openDecisions: [], criteria: [{ id: 'AC1', given: 'An integer n', when: 'increment is called', then: 'returns n+1', verification: 'Node assertion' }] };
}
function documents(root) {
  const s = read(root);
  const design = { requirements: s.artifacts.requirements.digest, coverage: ['AC1'], components: ['increment'], interfaces: ['number -> number'], dataFlows: ['input -> output'], decisions: ['Pure function over service: no network'], nonfunctional: ['Deterministic, no I/O'] };
  const plan = { requirements: s.artifacts.requirements.digest, design: null, tasks: [{ id: 'P1', criteria: ['AC1'], files: ['product.js'], dependencies: [], verification: 'node assertion' }], testStrategy: ['Assert exact output'], risks: [] };
  const d = input(root, 'design', design);
  plan.design = require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root, d))).digest('hex');
  return { design: d, plan: input(root, 'plan', plan) };
}
function submit(root, sources = {}) {
  const s = read(root); return event(root, 'submit', { token: s.active.token, sources }, s.active.actor);
}
function targets(s) { return Object.fromEntries(Object.entries(s.artifacts).map(([key, a]) => [key, a.digest])); }
function report(root, verdict = 'approved', route, findings = [], coverage = []) {
  return { verdict, targets: targets(read(root)), summary: 'Reviewed exact artifacts against requirements', findings, coverage, ...(route ? { route } : {}) };
}
function review(root, r) { const s = read(root); return event(root, 'review', { token: s.active.token, report: r || report(root) }, s.active.actor); }
function prepare(root) {
  dispatch(root, 'ba', 'ba-1'); submit(root, { requirements: input(root, 'requirements', requirements()) });
  dispatch(root, 'reviewer', 'review-req'); review(root);
  dispatch(root, 'planner', 'planner-1'); submit(root, documents(root));
  dispatch(root, 'reviewer', 'review-plan'); review(root);
}
function check(root, argv = [process.execPath, '-e', 'if(require("./product")(1)!==2)process.exit(1)']) {
  const s = read(root);
  return api.check(root, 'T1', { edition: s.edition, expectedRevision: s.revision, actor: s.active.actor, token: s.active.token, argv });
}
function verify(root) {
  dispatch(root, 'developer', 'dev-1'); check(root); submit(root);
  dispatch(root, 'reviewer', 'review-code'); check(root);
  const id = read(root).checks.at(-1).id;
  const resolved = read(root).findings.filter(f => f.disposition === 'open').map(f => ({ ...f, disposition: 'resolved', evidence: 'Independent passing check ' + id }));
  return review(root, report(root, 'approved', undefined, resolved, [{ id: 'AC1', status: 'pass', evidence: [id] }]));
}
const finding = (owner = 'ba', artifact = 'requirements') => ({ id: 'F1', requirement: 'AC1', artifact, severity: 'high', owner, scenario: 'Ambiguous or wrong behavior', evidence: 'Exact observed case', resolution: 'Specify and repair', disposition: 'open', consequential: false });

for (const edition of ['codex', 'claude']) {
  test(`${edition}: full workflow with actual subprocess checks and explicit owner acceptance`, () => {
    const root = fixture(edition); prepare(root); verify(root);
    assert.equal(read(root).stage, 'user_acceptance');
    assert.throws(() => event(root, 'accept', { targets: targets(read(root)), reason: 'yes' }), /owner|Gary|user/i);
    event(root, 'accept', { targets: targets(read(root)), reason: 'Explicit test fixture owner decision' }, { role: 'user', context: 'Gary' });
    assert.equal(read(root).stage, 'completed');
    const history = read(root).history;
    assert.ok(history.length > 10); assert.equal(history.at(-1).priorRevision, read(root).revision - 1);
  });
}
test('setup is project-local, repeatable, preserves settings, refuses conflicts and other edition', () => {
  const root = fixture('codex'); const settings = path.join(root, '.codex', 'config.toml');
  fs.mkdirSync(path.dirname(settings), { recursive: true }); fs.writeFileSync(settings, 'model = "user-selected"\n');
  api.setup(root, { edition: 'codex', runtimeVersion: 'fixture-1' });
  assert.equal(fs.readFileSync(settings, 'utf8'), 'model = "user-selected"\n');
  assert.throws(() => api.setup(root, { edition: 'claude', runtimeVersion: 'fixture-1' }), /edition|conflict/i);
  const skill = path.join(root, '.agents/skills/hammer-swe/SKILL.md'); fs.appendFileSync(skill, 'user change');
  assert.throws(() => api.setup(root, { edition: 'codex', runtimeVersion: 'fixture-1' }), /conflict|changed/i);
});
test('skip gates, wrong roles, wrong runtime, stale versions and concurrent active workers rejected', () => {
  const root = fixture();
  assert.throws(() => dispatch(root, 'developer', 'dev'), /role|stage/i);
  const old = read(root); dispatch(root, 'ba', 'ba');
  assert.throws(() => dispatch(root, 'ba', 'ba2'), /active|busy/i);
  assert.throws(() => api.act(root, 'T1', { type: 'resume', expectedRevision: old.revision, edition: old.edition, actor: { role: 'coordinator', context: 'c' } }), /stale/i);
  assert.throws(() => api.act(root, 'T1', { type: 'resume', expectedRevision: read(root).revision, edition: old.edition === 'codex' ? 'claude' : 'codex', actor: { role: 'coordinator', context: 'c' } }), /edition/i);
});
test('requirements content, missing decisions and self approval fail closed', () => {
  const root = fixture(); dispatch(root, 'ba', 'ba');
  assert.throws(() => submit(root, { requirements: input(root, 'requirements', {}) }), /goals|requirements/i);
  const doc = requirements(); doc.openDecisions = ['Business threshold unresolved'];
  assert.throws(() => submit(root, { requirements: input(root, 'requirements', doc) }), /decision/i);
  submit(root, { requirements: input(root, 'requirements', requirements()) });
  assert.throws(() => dispatch(root, 'reviewer', 'ba'), /independent|author/i);
  dispatch(root, 'reviewer', 'reviewer'); const r = report(root); r.targets.requirements = 'wrong';
  assert.throws(() => review(root, r), /revision|target/i);
  r.targets = targets(read(root)); r.findings = [finding()];
  assert.throws(() => review(root, r), /finding|unresolved/i);
});
test('requirements rejection routes BA and third failure blocks across recovery', () => {
  const root = fixture();
  for (let i = 0; i < 3; i++) {
    dispatch(root, 'ba', `ba-${i}`); submit(root, { requirements: input(root, 'requirements', requirements()) });
    dispatch(root, 'reviewer', `r-${i}`); review(root, report(root, 'changes_requested', 'requirements', [finding()]));
    if (i < 2) assert.equal(read(root).stage, 'requirements');
  }
  assert.equal(read(root).status, 'blocked'); assert.equal(read(root).attempts.requirements_review, 3);
  event(root, 'resume'); assert.equal(read(root).attempts.requirements_review, 3);
  assert.throws(() => dispatch(root, 'ba', 'b-again'), /blocked/i);
});
test('interrupted dispatch must be explicitly released and old token cannot submit', () => {
  const root = fixture(); dispatch(root, 'ba', 'ba'); const old = read(root).active;
  event(root, 'resume'); assert.equal(read(root).active.token, old.token);
  event(root, 'release', { token: old.token, reason: 'Confirmed interrupted worker stopped' });
  dispatch(root, 'ba', 'ba2');
  assert.throws(() => event(root, 'submit', { token: old.token, sources: {} }, old.actor), /token|context/i);
});
test('plan requires design contracts, dependencies and exact input revisions', () => {
  const root = fixture(); dispatch(root, 'ba', 'ba'); submit(root, { requirements: input(root, 'requirements', requirements()) });
  dispatch(root, 'reviewer', 'req-r'); review(root); dispatch(root, 'planner', 'planner');
  assert.throws(() => submit(root, { plan: input(root, 'plan', {}) }), /design/i);
  const docs = documents(root); const plan = JSON.parse(fs.readFileSync(path.join(root, docs.plan))); plan.requirements = 'stale'; input(root, 'plan', plan);
  assert.throws(() => submit(root, docs), /revision|requirements/i);
});
test('upstream source change invalidates all downstream approvals and preserves attempts', () => {
  const root = fixture(); prepare(root); verify(root); const before = read(root);
  fs.appendFileSync(path.join(root, before.artifacts.requirements.source), '\n'); event(root, 'resume');
  const s = read(root); assert.equal(s.stage, 'requirements'); assert.equal(s.status, 'changes_requested');
  assert.deepEqual(s.approvals, {}); assert.equal(s.attempts.verification, 1);
  assert.ok(s.history.at(-1).reason.includes('requirements'));
});
test('code content, new/deleted files and executable modes invalidate approval', () => {
  for (const mutate of [root => fs.appendFileSync(path.join(root, 'product.js'), '//changed'), root => fs.writeFileSync(path.join(root, 'new.js'), '//new'), root => fs.unlinkSync(path.join(root, 'product.js')), root => fs.chmodSync(path.join(root, 'product.js'), 0o755)]) {
    const root = fixture(); prepare(root); verify(root); mutate(root); event(root, 'resume');
    assert.equal(read(root).stage, 'implementation'); assert.equal(read(root).approvals.verification, undefined);
  }
});
test('failed seeded behavior routes developer, repaired code needs new independent checks', () => {
  const root = fixture(); prepare(root); fs.writeFileSync(path.join(root, 'product.js'), 'module.exports = n => n;');
  dispatch(root, 'developer', 'bad-dev'); check(root); submit(root);
  dispatch(root, 'reviewer', 'bad-review'); check(root);
  assert.throws(() => review(root, report(root)), /check|evidence|coverage/i);
  review(root, report(root, 'changes_requested', 'implementation', [finding('developer', 'code')]));
  fs.writeFileSync(path.join(root, 'product.js'), 'module.exports = n => n+1;');
  verify(root); assert.equal(read(root).stage, 'user_acceptance');
});
test('edited execution evidence and unverified coverage cannot approve', () => {
  const root = fixture(); prepare(root); dispatch(root, 'developer', 'dev'); check(root); submit(root);
  dispatch(root, 'reviewer', 'review'); check(root);
  const id = read(root).checks.at(-1).id;
  assert.throws(() => review(root, report(root, 'approved', undefined, [], [{ id: 'AC1', status: 'not_run', evidence: [id] }])), /coverage|criterion/i);
  const evidence = read(root).checks.at(-1); fs.appendFileSync(path.join(root, evidence.result), 'forged');
  assert.throws(() => review(root, report(root, 'approved', undefined, [], [{ id: 'AC1', status: 'pass', evidence: [id] }])), /evidence|integrity|check/i);
});
test('review routing cannot skip upstream owners and owner change request invalidates dependent gates', () => {
  const root = fixture(); prepare(root); verify(root);
  event(root, 'request_changes', { route: 'planning', reason: 'Interface change', targets: targets(read(root)) }, { role: 'user', context: 'Gary' });
  assert.equal(read(root).stage, 'planning'); assert.ok(read(root).approvals.requirements_review); assert.equal(read(root).approvals.plan_review, undefined);
});
test('path escape, symlink, gitlink and policy drift rejected', () => {
  const root = fixture(); dispatch(root, 'ba', 'ba');
  assert.throws(() => submit(root, { requirements: '../escape.json' }), /path|relative|input/i);
  fs.symlinkSync('/etc/passwd', path.join(root, 'secret-link'));
  assert.throws(() => api.codeIdentity(root), /link/i); fs.unlinkSync(path.join(root, 'secret-link'));
  execFileSync('git', ['-C', root, 'update-index', '--add', '--cacheinfo', '160000,1111111111111111111111111111111111111111,submodule']);
  assert.throws(() => api.codeIdentity(root), /submodule/i);
  const config = JSON.parse(fs.readFileSync(path.join(root, '.hammer/config.json'))); config.policy.files[0].digest = 'bad';
  fs.writeFileSync(path.join(root, '.hammer/config.json'), JSON.stringify(config));
  assert.throws(() => read(root), /policy|digest/i);
});
test('CLI reports actual workflow state, rejects malformed operations and stays in chosen tool', () => {
  const root = fixture(); const cli = path.resolve(__dirname, '../../scripts/hammer-swe.js');
  const out = JSON.parse(execFileSync(process.execPath, [cli, 'status', root, 'T1'], { encoding: 'utf8' }));
  assert.equal(out.stage, 'requirements');
  assert.throws(() => execFileSync(process.execPath, [cli, 'act', root, 'T1', '-'], { input: '{}', stdio: ['pipe', 'pipe', 'pipe'] }));
});

test('synthetic check receipt cannot be injected through public mutation API', () => {
  const root = fixture(); prepare(root); dispatch(root, 'developer', 'dev');
  const s = read(root);
  assert.throws(() => event(root, 'check', { token: s.active.token, check: { outcome: 'pass' } }, s.active.actor), /executed|injection/i);
});
test('acceptance revalidates previously approved evidence and reopens changed code', () => {
  const root = fixture(); prepare(root); verify(root);
  const before = read(root); fs.appendFileSync(path.join(root, before.checks.at(-1).result), 'tamper');
  assert.throws(() => event(root, 'accept', { targets: targets(before), reason: 'accept' }, { role: 'user', context: 'Gary' }), /changed|reconciled/i);
  assert.equal(read(root).stage, 'implementation'); assert.equal(read(root).acceptance, null);
});
test('low-severity findings need explicit disposition; consequential deferrals need owner decision', () => {
  const root = fixture(); dispatch(root, 'ba', 'ba'); submit(root, { requirements: input(root, 'requirements', requirements()) });
  dispatch(root, 'reviewer', 'r'); const f = { ...finding(), severity: 'low', disposition: 'accepted', consequential: true };
  const r = report(root, 'approved', undefined, [f]);
  assert.throws(() => review(root, r), /owner decision/i);
  event(root, 'decision', { finding: 'F1', targets: targets(read(root)), reason: 'Explicit scoped fixture deferral' }, { role: 'user', context: 'Gary' });
  review(root, r); assert.equal(read(root).stage, 'planning');
});
test('design finding returns planner; requirements finding from design returns BA', () => {
  for (const route of ['planning', 'requirements']) {
    const root = fixture(); dispatch(root, 'ba', 'ba'); submit(root, { requirements: input(root, 'requirements', requirements()) });
    dispatch(root, 'reviewer', 'req-r'); review(root); dispatch(root, 'planner', 'p'); submit(root, documents(root));
    dispatch(root, 'reviewer', 'design-r');
    const f = route === 'planning' ? finding('planner', 'design') : finding();
    assert.throws(() => review(root, report(root, 'changes_requested', 'implementation', [f])), /route|owner/i);
    review(root, report(root, 'changes_requested', route, [f]));
    assert.equal(read(root).stage, route); assert.equal(read(root).attempts.plan_review, 1);
    assert.equal(Boolean(read(root).approvals.requirements_review), route === 'planning');
  }
});
test('design and verification each block on third failure without resetting upstream counters', () => {
  for (const gate of ['plan_review', 'verification']) {
    const root = fixture();
    dispatch(root, 'ba', 'ba'); submit(root, { requirements: input(root, 'requirements', requirements()) }); dispatch(root, 'reviewer', 'req-r'); review(root);
    for (let i = 0; i < 3; i++) {
      if (gate === 'plan_review' || i === 0) { dispatch(root, 'planner', 'p'); submit(root, documents(root)); }
      if (gate === 'verification') {
        if (i === 0) { dispatch(root, 'reviewer', 'plan-r'); review(root); }
        dispatch(root, 'developer', 'd'); check(root); submit(root);
      }
      dispatch(root, 'reviewer', `r-${i}`);
      const route = gate === 'plan_review' ? 'planning' : 'implementation';
      review(root, report(root, 'changes_requested', route, [finding(gate === 'plan_review' ? 'planner' : 'developer', gate === 'plan_review' ? 'plan' : 'code')]));
    }
    assert.equal(read(root).status, 'blocked'); assert.equal(read(root).attempts[gate], 3);
    assert.equal(read(root).attempts.requirements_review, 1);
  }
});
test('unavailable and timed-out commands are recorded honestly and cannot pass verification', () => {
  const root = fixture(); prepare(root); dispatch(root, 'developer', 'd'); check(root); submit(root); dispatch(root, 'reviewer', 'r');
  check(root, ['/nonexistent/hammer-command']); assert.equal(read(root).checks.at(-1).outcome, 'unavailable');
  const s = read(root);
  api.check(root, 'T1', { edition: s.edition, expectedRevision: s.revision, actor: s.active.actor, token: s.active.token, argv: [process.execPath, '-e', 'setTimeout(()=>{},1000)'], timeoutMs: 10 });
  assert.equal(read(root).checks.at(-1).outcome, 'fail');
  assert.throws(() => review(root, report(root)), /check/i);
});
test('process termination lock is not stolen and history remains unchanged', () => {
  const root = fixture(); const file = path.join(root, '.hammer/work/T1/state.json');
  fs.writeFileSync(`${file}.ecc-state.lock`, JSON.stringify({ pid: 99999999, hostname: os.hostname() }));
  const before = fs.readFileSync(file);
  assert.throws(() => event(root, 'resume'), /busy/i); assert.ok(before.equals(fs.readFileSync(file)));
});
test('code mutation during command execution invalidates receipt authority', () => {
  const root = fixture(); prepare(root); dispatch(root, 'developer', 'd');
  check(root, [process.execPath, '-e', 'require("fs").appendFileSync("product.js","// mutate");']);
  const receipt = read(root).checks.at(-1); assert.equal(receipt.codeUnchanged, false); assert.equal(receipt.outcome, 'fail');
});

test('open findings cannot disappear from a later clean review', () => {
  const root = fixture(); dispatch(root, 'ba', 'ba'); submit(root, { requirements: input(root, 'requirements', requirements()) });
  dispatch(root, 'reviewer', 'r1'); review(root, report(root, 'changes_requested', 'requirements', [finding()]));
  dispatch(root, 'ba', 'ba'); submit(root, { requirements: input(root, 'requirements', requirements()) }); dispatch(root, 'reviewer', 'r2');
  assert.throws(() => review(root, report(root)), /outstanding|finding|disposition/i);
  review(root, report(root, 'approved', undefined, [{ ...finding(), disposition: 'resolved', evidence: 'Reviewed new measurable Gherkin', resolution: 'Ambiguity removed' }]));
});
test('approval on third review does not replenish exhausted gate after source change', () => {
  const root = fixture();
  for (let i = 0; i < 3; i++) {
    dispatch(root, 'ba', 'ba'); submit(root, { requirements: input(root, 'requirements', requirements()) }); dispatch(root, 'reviewer', `r${i}`);
    review(root, report(root, i === 2 ? 'approved' : 'changes_requested', i === 2 ? undefined : 'requirements', [{ ...finding(), disposition: i === 2 ? 'resolved' : 'open' }]));
  }
  fs.appendFileSync(path.join(root, read(root).artifacts.requirements.source), '\n'); event(root, 'resume');
  assert.equal(read(root).status, 'blocked'); assert.equal(read(root).attempts.requirements_review, 3);
});
test('executing checkout must match pinned policy source and complete source list', () => {
  for (const mutate of [config => { config.sourceRoot = '/tmp/other-checkout'; }, config => { config.policy.files.pop(); config.policy.digest = require('../../scripts/lib/context-profile-support').digestObject(config.policy.files); }]) {
    const root = fixture(); const file = path.join(root, '.hammer/config.json'); const config = JSON.parse(fs.readFileSync(file)); mutate(config); fs.writeFileSync(file, JSON.stringify(config));
    assert.throws(() => read(root), /policy|source/i);
  }
});

test('owner can resolve ordinary decision block but cannot reset exhausted review budget', () => {
  const root = fixture(); event(root, 'block', { reason: 'Business decision unavailable' });
  assert.throws(() => event(root, 'unblock', { targets: {}, reason: 'decision supplied' }), /owner/i);
  event(root, 'unblock', { targets: {}, reason: 'Owner supplied decision, preserved scope' }, { role: 'user', context: 'Gary' });
  assert.equal(read(root).status, 'changes_requested'); dispatch(root, 'ba', 'ba');
});

test('prior high finding cannot be downgraded or retargeted to evade resolution', () => {
  const root = fixture(); dispatch(root, 'ba', 'ba'); submit(root, { requirements: input(root, 'requirements', requirements()) }); dispatch(root, 'reviewer', 'r1');
  review(root, report(root, 'changes_requested', 'requirements', [finding()])); dispatch(root, 'ba', 'ba'); submit(root, { requirements: input(root, 'requirements', requirements()) }); dispatch(root, 'reviewer', 'r2');
  assert.throws(() => review(root, report(root, 'approved', undefined, [{ ...finding(), severity: 'low', disposition: 'accepted' }])), /downgraded|identity|severity/i);
});
test('invalid persisted lifecycle state and impossible prerequisites fail closed', () => {
  for (const mutate of [s => { s.stage = 'invented'; }, s => { s.stage = 'implementation'; s.responsibleRole = s.nextRole = 'developer'; }, s => { s.attempts.verification = -1; }]) {
    const root = fixture(); const file = path.join(root, '.hammer/work/T1/state.json'); const s = read(root); mutate(s); fs.writeFileSync(file, JSON.stringify(s));
    assert.throws(() => read(root), /Invalid|prerequisite/i);
  }
});
test('public API exposes no receipt injection primitive', () => { assert.equal(api.recordCheck, undefined); });

test('ordinary block remains recoverable when upstream source changes during interruption', () => {
  const root = fixture(); prepare(root); event(root, 'block', { reason: 'Required data unavailable' });
  const before = read(root); fs.appendFileSync(path.join(root, before.artifacts.requirements.source), '\n'); event(root, 'resume');
  assert.equal(read(root).stage, 'requirements'); assert.equal(read(root).status, 'blocked');
  event(root, 'unblock', { targets: targets(read(root)), reason: 'Owner supplied missing data' }, { role: 'user', context: 'Gary' });
  dispatch(root, 'ba', 'ba-new'); assert.equal(read(root).active.actor.context, 'ba-new');
});

test('competing CLI processes cannot publish two updates against one task revision', async () => {
  const root = fixture(); const s = read(root); const cli = path.resolve(__dirname, '../../scripts/hammer-swe.js');
  const run = context => new Promise((resolve, reject) => {
    const child = require('node:child_process').spawn(process.execPath, [cli, 'act', root, 'T1', '-']);
    let stderr = ''; child.stderr.on('data', data => { stderr += data; }); child.stdout.resume();
    child.on('error', reject); child.on('close', code => resolve({ code, stderr }));
    child.stdin.end(JSON.stringify({ type: 'dispatch', edition: s.edition, expectedRevision: s.revision, actor: { role: 'ba', context } }));
  });
  const results = await Promise.all([run('process-a'), run('process-b')]);
  assert.equal(results.filter(r => r.code === 0).length, 1); assert.equal(results.filter(r => r.code === 1).length, 1);
  assert.match(results.find(r => r.code === 1).stderr, /stale|busy/i);
  assert.equal(read(root).revision, 1); assert.equal(read(root).history.length, 2);
});

test('symlinks containing missing in their names are rejected rather than treated as deletion', () => {
  const root = fixture();
  fs.symlinkSync('/etc/passwd', path.join(root, 'missing-symlink'));
  assert.throws(() => api.codeIdentity(root), /link/i);
  fs.unlinkSync(path.join(root, 'missing-symlink')); fs.symlinkSync('/etc/hosts', path.join(root, 'missing-symlink'));
  assert.throws(() => api.codeIdentity(root), /link/i);
});
test('historical finding can be resolved when reviewed requirements replace its criterion', () => {
  const root = fixture(); dispatch(root, 'ba', 'ba'); submit(root, { requirements: input(root, 'requirements', requirements()) }); dispatch(root, 'reviewer', 'r1');
  review(root, report(root, 'changes_requested', 'requirements', [finding()]));
  const doc = requirements(); doc.criteria[0].id = 'AC2'; dispatch(root, 'ba', 'ba'); submit(root, { requirements: input(root, 'requirements', doc) }); dispatch(root, 'reviewer', 'r2');
  review(root, report(root, 'approved', undefined, [{ ...finding(), disposition: 'resolved', evidence: 'Replacement AC2 now states measurable behavior', resolution: 'Original ambiguous criterion retired and replaced' }]));
  assert.equal(read(root).stage, 'planning'); assert.equal(read(root).findings[0].requirement, 'AC1'); assert.equal(read(root).findings[0].disposition, 'resolved');
});
