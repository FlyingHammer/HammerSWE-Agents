'use strict';
const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');
const { install } = require('../../install-hammer-swe');
const roots = [];
afterEach(() => { for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true }); });
function project(git = true) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'hammer install spaces ')); roots.push(root);
  if (git) execFileSync('git', ['init', '-q', root]);
  return root;
}
function runner(edition, result = { status: 0, stdout: 'fixture-runtime 1.0\n' }) {
  return (file, args, options) => {
    if (file === edition) { assert.deepEqual(args, ['--version']); assert.equal(options.shell, false); return result; }
    assert.equal(file, 'git'); return spawnSync(file, args, options);
  };
}
for (const edition of ['codex', 'claude']) test(`${edition}: one command installs and safely repeats in project with spaces`, () => {
  const root = project(); const native = edition === 'codex' ? '.agents' : '.claude';
  fs.mkdirSync(path.join(root, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(root, '.claude/settings.json'), '{"preserve":"user"}');
  const options = { cwd: root, run: runner(edition) };
  const result = install([edition], options); assert.match(result, /\/hammer-swe/);
  const config = fs.readFileSync(path.join(root, '.hammer/config.json'));
  install([edition, root], options); assert.ok(config.equals(fs.readFileSync(path.join(root, '.hammer/config.json'))));
  assert.equal(JSON.parse(config).runtimeVersion, 'fixture-runtime 1.0');
  assert.ok(fs.existsSync(path.join(root, native, 'skills/hammer-swe/SKILL.md')));
  assert.equal(fs.readFileSync(path.join(root, '.claude/settings.json'), 'utf8'), '{"preserve":"user"}');
});
test('help is available without tools, including real command-line invocation', () => {
  assert.match(install(['--help'], { run: () => { throw new Error('must not spawn'); } }), /codex\|claude/);
  const out = execFileSync(process.execPath, [path.resolve(__dirname, '../../install-hammer-swe.js'), '--help'], { encoding: 'utf8' });
  assert.match(out, /--init-git/);
});
test('invalid edition or options reject before writing', () => {
  const root = project();
  for (const args of [[], ['other'], ['codex', '--unsafe'], ['codex', root, 'extra']]) {
    assert.throws(() => install(args, { cwd: root }), /usage|edition|option|argument/i);
    assert.equal(fs.existsSync(path.join(root, '.hammer')), false);
  }
});
test('missing, failed, blank and timed-out runtime versions fail without installing', () => {
  for (const result of [{ error: { code: 'ENOENT' }, status: null }, { status: 1, stdout: '' }, { status: 0, stdout: '  ' }, { error: { code: 'ETIMEDOUT' }, status: null }]) {
    const root = project();
    assert.throws(() => install(['codex'], { cwd: root, run: runner('codex', result) }), /codex|version/i);
    assert.equal(fs.existsSync(path.join(root, '.hammer')), false);
  }
});
test('Git initialization requires explicit flag and does not create nested repositories', () => {
  const root = project(false); const options = { cwd: root, run: runner('codex') };
  assert.throws(() => install(['codex'], options), /--init-git/);
  assert.equal(fs.existsSync(path.join(root, '.git')), false);
  install(['codex', '--init-git'], options); assert.ok(fs.existsSync(path.join(root, '.git')));
  const nested = path.join(root, 'nested'); fs.mkdirSync(nested);
  assert.throws(() => install(['codex', '--init-git', nested], options), /root/i);
  assert.equal(fs.existsSync(path.join(nested, '.git')), false);
});
test('installer preserves edition conflicts and reports invalid project or Git availability', () => {
  const root = project(); install(['codex'], { cwd: root, run: runner('codex') });
  const config = fs.readFileSync(path.join(root, '.hammer/config.json'));
  assert.throws(() => install(['claude'], { cwd: root, run: runner('claude') }), /conflict/i);
  assert.ok(config.equals(fs.readFileSync(path.join(root, '.hammer/config.json'))));
  assert.throws(() => install(['codex', path.join(root, 'absent')]), /directory|exist/i);
  assert.throws(() => install(['codex'], { cwd: root, run: (file, args, options) => file === 'git' ? { error: { code: 'ENOENT' } } : runner('codex')(file, args, options) }), /Git|git/);
});
