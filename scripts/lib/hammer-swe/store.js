'use strict';
const fs = require('node:fs');
const path = require('node:path');
const io = require('../context-profile-store-fs');
const { digestObject } = require('../context-profile-support');
const { withStateStoreLock } = require('../state-store/file-lock');
const { verifyConfig } = require('./setup');
const art = require('./artifacts');
const c = require('./contracts');
const life = require('./lifecycle');
const EXECUTED_CHECK = Symbol('executed-check');
function statePath(root, id) { c.demand(typeof id === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(id), 'Invalid task ID'); return path.join(root, '.hammer/work', id, 'state.json'); }
function load(root, id) {
  const config = verifyConfig(root); const s = io.readJson(statePath(root, id));
  c.demand(s.id === id && s.version === 1 && s.edition === config.edition && s.policy === config.policy.digest && s.repository === root, 'Invalid persisted task/config identity');
  validateState(s);
  c.demand(Number.isInteger(s.revision) && s.history.length === s.revision + 1 && s.history.every((h, i) => h.revision === i && h.priorRevision === i - 1), 'Invalid task history/revision');
  return s;
}
function validateState(s) {
  c.demand(Object.hasOwn(life.roles, s.stage) && ['draft', 'in_review', 'changes_requested', 'approved', 'blocked'].includes(s.status), 'Invalid lifecycle stage/status');
  c.demand(s.responsibleRole === (s.status === 'blocked' ? 'user' : life.roles[s.stage]) && s.nextRole === s.responsibleRole, 'Invalid persisted role');
  for (const gate of life.gates) c.demand(Number.isInteger(s.attempts[gate]) && s.attempts[gate] >= 0 && s.attempts[gate] <= 3, 'Invalid persisted review attempts');
  for (const [gate, approval] of Object.entries(s.approvals)) {
    c.demand(life.gates.includes(gate) && s.reviews[approval.review]?.verdict === 'approved', 'Invalid persisted approval');
    for (const [key, digest] of Object.entries(approval.targets)) c.demand(s.artifacts[key]?.digest === digest, 'Persisted approval revision mismatch');
  }
  if (['planning', 'plan_review', 'implementation', 'verification', 'user_acceptance', 'completed'].includes(s.stage)) c.demand(s.approvals.requirements_review, 'Requirements approval prerequisite missing');
  if (['implementation', 'verification', 'user_acceptance', 'completed'].includes(s.stage)) c.demand(s.approvals.plan_review, 'Design/plan approval prerequisite missing');
  if (['user_acceptance', 'completed'].includes(s.stage)) c.demand(s.approvals.verification, 'Verification prerequisite missing');
  if (s.active) c.demand(s.active.stage === s.stage && s.active.actor.role === life.roles[s.stage], 'Invalid persisted dispatch');
}
function create(root, options) {
  const config = verifyConfig(root); const file = statePath(root, options.id);
  c.text(options.goal, 'task goal'); c.text(options.owner, 'owner identity');
  c.proseList(options.constraints || [], 'constraints'); c.proseList(options.materials || [], 'materials');
  io.ensureParents(root, `.hammer/work/${options.id}/state.json`);
  return withStateStoreLock(file, () => {
    c.demand(!fs.existsSync(file), 'Task already exists; resume instead');
    const state = { version: 1, id: options.id, goal: options.goal, owner: options.owner, constraints: options.constraints || [], materials: options.materials || [],
      edition: config.edition, runtimeVersion: config.runtimeVersion, repository: root, configVersion: config.version, policy: config.policy.digest,
      revision: 0, stage: 'requirements', status: 'draft', responsibleRole: 'ba', nextRole: 'ba', nextAction: 'Dispatch BA',
      artifacts: {}, versions: {}, submissions: [], authors: [], approvals: {}, reviews: [], findings: [], decisions: [], blockers: [], checks: [], active: null, acceptance: null,
      attempts: { requirements_review: 0, plan_review: 0, verification: 0 },
      history: [{ revision: 0, priorRevision: -1, actor: { role: 'coordinator', context: 'setup' }, type: 'create', priorStage: null, reason: options.goal, timestamp: new Date().toISOString() }] };
    io.writeExclusive(file, io.jsonBytes(state)); return state;
  });
}
function publish(root, state, prior, event, reason) {
  state.revision = prior.revision + 1;
  state.history.push({ revision: state.revision, priorRevision: prior.revision, priorStage: prior.stage, priorStatus: prior.status, priorDigest: digestObject(prior), actor: event.actor,
    type: event.type, reason: reason || event.reason || event.type, artifacts: c.targets(state), timestamp: new Date().toISOString() });
  io.atomicJson(statePath(root, state.id), state); return state;
}
function submit(root, state, event) {
  const sources = event.sources || {}; const context = event.actor.context;
  const save = (key, validate, dependencies) => {
    c.demand(typeof sources[key] === 'string', `Missing ${key} artifact source`);
    c.inputPath(root, state.id, sources[key]);
    const content = io.readJson(c.safePath(root, sources[key])); validate(content);
    const version = (state.versions[key] || 0) + 1;
    const a = art.snapshot(root, state.id, sources[key], content, context, { version, dependencies });
    state.artifacts[key] = a; state.versions[key] = version; state.submissions.push({ artifact: key, ...a });
  };
  if (state.stage === 'requirements') {
    save('requirements', c.validateRequirements, {}); state.stage = 'requirements_review';
  } else if (state.stage === 'planning') {
    c.demand(state.approvals.requirements_review, 'Reviewed requirements required');
    save('design', d => c.validateDesign(d, state.artifacts.requirements), c.targets(state));
    save('plan', p => c.validatePlan(p, state.artifacts.requirements, state.artifacts.design), c.targets(state));
    state.stage = 'plan_review';
  } else {
    c.demand(state.stage === 'implementation' && state.approvals.plan_review, 'Reviewed design and plan required');
    const code = { ...art.codeIdentity(root), version: (state.versions.code || 0) + 1, context, dependencies: c.targets(state) };
    state.artifacts.code = code; state.versions.code = code.version; state.submissions.push({ artifact: 'code', ...code }); state.stage = 'verification';
  }
  if (!state.authors.includes(context)) state.authors.push(context);
  state.active = null; state.status = 'in_review'; state.nextAction = 'Dispatch independent reviewer';
}
function verifyEvidence(root, state, report) {
  const signature = digestObject(art.signature(root, state));
  const fresh = state.checks.filter(check => digestObject(check.signature) === signature);
  for (const check of fresh) c.verifyResult(root, check);
  const reviewer = fresh.filter(check => check.context === state.active.actor.context);
  c.demand(reviewer.length > 0 && reviewer.every(check => check.outcome === 'pass'), 'Independent reviewer checks missing or failed/unverified');
  c.demand(fresh.some(check => check.role === 'developer' && check.outcome === 'pass'), 'Developer passing execution evidence required');
  c.list(report.coverage, 'acceptance coverage', true);
  const required = state.artifacts.requirements.content.criteria.map(c => c.id);
  c.demand(report.coverage.length === required.length && new Set(report.coverage.map(c => c.id)).size === required.length, 'Every criterion needs coverage');
  for (const item of report.coverage) {
    c.demand(required.includes(item.id) && item.status === 'pass', 'Criterion coverage must pass');
    c.list(item.evidence, 'criterion evidence', true);
    c.demand(item.evidence.every(id => reviewer.some(check => check.id === id && check.outcome === 'pass')), 'Criterion needs fresh independent evidence');
  }
}
function act(root, id, event, authorization) {
  c.demand(event.type !== 'check' || authorization === EXECUTED_CHECK, 'Checks must be executed through the check command; receipt injection forbidden');
  return withStateStoreLock(statePath(root, id), () => {
    const prior = load(root, id);
    c.demand(event.edition === prior.edition, 'Selected runtime edition mismatch');
    c.demand(event.expectedRevision === prior.revision, 'Stale task revision: read status and reconcile');
    const state = structuredClone(prior);
    let changed = art.changed(root, state);
    if (!changed && state.approvals.verification) {
      try {
        const approved = state.reviews[state.approvals.verification.review];
        const ids = new Set(approved.coverage.flatMap(item => item.evidence));
        for (const receipt of state.checks.filter(check => ids.has(check.id) || (check.role === 'developer' && digestObject(check.signature) === digestObject(art.signature(root, state))))) c.verifyResult(root, receipt);
      } catch (_error) { changed = 'code'; }
    }
    if (changed) {
      life.invalidate(state, { requirements: 'requirements', design: 'planning', plan: 'planning', code: 'implementation' }[changed], `Tracked ${changed} changed; approval and downstream evidence invalidated`);
      state.responsibleRole = state.status === 'blocked' ? 'user' : life.roles[state.stage]; state.nextRole = state.responsibleRole;
      const reconciled = publish(root, state, prior, { ...event, type: 'invalidate' }, state.nextAction);
      if (event.type === 'resume') return reconciled;
      throw new Error(`Artifact changed; reconciled revision ${reconciled.revision}. Read status before retrying`);
    }
    life.apply(state, event, { submit: (s, e) => submit(root, s, e), verifyEvidence: r => verifyEvidence(root, state, r) });
    return publish(root, state, prior, event);
  }, { timeoutMs: 250 });
}
function recordCheck(root, id, event) { return act(root, id, event, EXECUTED_CHECK); }
module.exports = { statePath, load, create, act, recordCheck };
