'use strict';
const fs = require('node:fs');
const path = require('node:path');
const io = require('../context-profile-store-fs');
const { digestObject } = require('../context-profile-support');
const { withStateStoreLock } = require('../state-store/file-lock');
const c = require('./contracts');
const { repository } = require('./artifacts');
const sourceRoot = path.resolve(__dirname, '../../..');
const templates = ['requirements', 'design', 'plan', 'review'];
const definitions = ['skills/intent-driven-development/SKILL.md', 'agents/architect.md', 'agents/planner.md', 'skills/tdd-workflow/SKILL.md', 'agents/code-reviewer.md', 'skills/verification-loop/SKILL.md'];
function policyFiles() {
  const files = new Set();
  function visit(file) {
    if (files.has(file)) return; files.add(file);
    const text = io.read(path.join(sourceRoot, file)).toString('utf8');
    if (!file.endsWith('.js')) return;
    for (const match of text.matchAll(/require\(['"](\.[^'"]+)['"]\)/g)) {
      const resolved = require.resolve(path.resolve(sourceRoot, path.dirname(file), match[1]));
      const relative = path.relative(sourceRoot, resolved).split(path.sep).join('/');
      c.safePath(sourceRoot, relative); visit(relative);
    }
  }
  visit('scripts/hammer-swe.js'); visit('skills/hammer-swe/SKILL.md');
  for (const d of definitions) visit(d);
  for (const name of templates) visit(`skills/hammer-swe/templates/${name}.json`);
  return [...files].sort().map(file => ({ path: file, digest: io.hash(io.read(path.join(sourceRoot, file))) }));
}
function verifyConfig(root) {
  const config = io.readJson(path.join(root, '.hammer/config.json'));
  c.demand(config.version === 1 && config.repository === root && ['codex', 'claude'].includes(config.edition), 'Invalid Hammer configuration/repository');
  c.demand(config.sourceRoot === sourceRoot, 'Executing policy source checkout differs from pinned source');
  c.demand(config.policy.digest === digestObject(config.policy.files) && config.policy.digest === digestObject(policyFiles()), 'Executor policy digest/source list mismatch');
  for (const file of config.policy.files) {
    c.demand(io.hash(io.read(c.safePath(config.sourceRoot, file.path))) === file.digest, 'Executor policy changed: reviewed new configuration required');
  }
  for (const file of config.installed) {
    c.demand(io.hash(io.read(c.safePath(root, file.path))) === file.digest, 'Installed definition/entrypoint changed: configuration conflict');
  }
  return config;
}
function definitionBody(bytes) { return bytes.toString('utf8').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, ''); }
function outputs(edition) {
  const prefix = edition === 'codex' ? '.agents' : '.claude';
  const native = edition === 'codex'
    ? 'Use Codex native spawn_agent for a fresh worker context. Obtain its returned agent ID; do not set model or reasoning overrides. Use native send_message/wait only within Codex. If native subagents are unavailable, stop at the independent-review gate and report unverified capability.'
    : 'Use Claude Code native Agent/Task subagent invocation for a fresh context. Retain its actual returned context ID. Omit model overrides; inherit the user-selected model. Stay in Claude Code. If native subagents are unavailable, stop at the independent-review gate and report unverified capability.';
  const skill = io.read(path.join(sourceRoot, 'skills/hammer-swe/SKILL.md')).toString('utf8');
  return [
    { path: `${prefix}/skills/hammer-swe/SKILL.md`, bytes: Buffer.from(`${skill}\n## Selected native edition: ${edition}\n\n${native}\n\nExecutor: ${JSON.stringify(path.join(sourceRoot, 'scripts/hammer-swe.js'))}. Configuration: .hammer/config.json.\n`) },
    ...definitions.map((file, index) => ({ path: `.hammer/definitions/${index}-${path.basename(path.dirname(file))}-${path.basename(file)}`, bytes: Buffer.from(`# Pinned ECC definition\n\nSource: ${file}\nUpstream ECC; MIT, see .hammer/LICENSE.ecc. Runtime frontmatter removed to preserve model/permission inheritance.\n\n${definitionBody(io.read(path.join(sourceRoot, file)))}`) })),
    ...templates.map(name => ({ path: `.hammer/templates/${name}.json`, bytes: io.read(path.join(sourceRoot, `skills/hammer-swe/templates/${name}.json`)) })),
    { path: '.hammer/LICENSE.ecc', bytes: io.read(path.join(sourceRoot, 'LICENSE')) }
  ];
}
function setup(target, options) {
  const root = repository(path.resolve(target));
  c.demand(['codex', 'claude'].includes(options.edition), 'Select codex or claude edition'); c.text(options.runtimeVersion, 'runtime version');
  // Preflight every output before any configuration or discovery-file writes.
  const files = outputs(options.edition); const policy = policyFiles();
  const config = { version: 1, edition: options.edition, runtimeVersion: options.runtimeVersion, repository: root, sourceRoot,
    entrypoint: '/hammer-swe', policy: { digest: digestObject(policy), files: policy },
    installed: files.map(f => ({ path: f.path, digest: io.hash(f.bytes) })) };
  const configPath = path.join(root, '.hammer/config.json');
  io.ensureParents(root, '.hammer/config.json');
  return withStateStoreLock(configPath, () => {
    if (fs.existsSync(configPath)) c.demand(digestObject(io.readJson(configPath)) === digestObject(config), 'Configuration edition/version/source conflict; preserve active project policy');
    for (const f of files) {
      // Existing missing parents are safe to create only after content preflight.
      const pieces = f.path.split('/'); let parent = root;
      for (const part of pieces) {
        parent = path.join(parent, part);
        const stat = fs.lstatSync(parent, { throwIfNoEntry: false });
        if (!stat) break;
        c.demand(!stat.isSymbolicLink(), 'Symbolic link in install path');
      }
      if (fs.existsSync(path.join(root, f.path))) c.demand(io.hash(io.read(path.join(root, f.path))) === io.hash(f.bytes), `Install conflict: ${f.path}`);
    }
    for (const f of files) { io.ensureParents(root, f.path); if (!fs.existsSync(path.join(root, f.path))) io.writeExclusive(path.join(root, f.path), f.bytes); }
    if (!fs.existsSync(configPath)) io.writeExclusive(configPath, io.jsonBytes(config));
    return config;
  });
}
module.exports = { setup, verifyConfig };
