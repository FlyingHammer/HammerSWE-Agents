'use strict';
const crypto = require('node:crypto');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const io = require('../context-profile-store-fs');
const { digestObject } = require('../context-profile-support');
const c = require('./contracts');
const art = require('./artifacts');
const { bound } = require('./lifecycle');
const store = require('./store');
function check(root, id, event) {
  const state = store.load(root, id); bound(state, event);
  c.demand(state.edition === event.edition && state.revision === event.expectedRevision, 'Stale task revision or edition');
  c.demand(['implementation', 'verification'].includes(state.stage), 'Checks require implementation/verification stage');
  c.proseList(event.argv, 'command argv', true); c.demand(event.argv.length <= 100, 'Too many command arguments');
  const timeout = event.timeoutMs ?? 60000; c.demand(Number.isInteger(timeout) && timeout > 0 && timeout <= 300000, 'Invalid command timeout');
  const cwd = event.cwd ? c.safePath(root, event.cwd) : root; c.demand(io.inspect(cwd).stat.isDirectory(), 'Check cwd must be directory');
  const signature = art.signature(root, state);
  const started = new Date().toISOString();
  // No shell: argv is supplied explicitly by the coordinator under host permissions.
  const result = spawnSync(event.argv[0], event.argv.slice(1), { cwd, encoding: 'utf8', timeout, maxBuffer: 1024 * 1024, shell: false });
  const unchanged = digestObject(signature) === digestObject(art.signature(root, state));
  const outcome = result.error?.code === 'ENOENT' ? 'unavailable' : result.status === 0 && !result.error && unchanged ? 'pass' : 'fail';
  const checkId = crypto.randomUUID(); const relative = `.hammer/work/${id}/evidence/${checkId}.txt`;
  const bytes = Buffer.from(JSON.stringify({ stdout: result.stdout || '', stderr: result.stderr || '', error: result.error?.message || null }, null, 2));
  io.ensureParents(root, relative); io.writeExclusive(path.join(root, relative), bytes);
  const receipt = { id: checkId, argv: event.argv, cwd: path.relative(root, cwd) || '.', exitStatus: result.status, signal: result.signal, outcome,
    started, completed: new Date().toISOString(), context: event.actor.context, role: event.actor.role, signature,
    result: relative, resultDigest: io.hash(bytes), codeUnchanged: unchanged };
  return store.recordCheck(root, id, { ...event, type: 'check', check: receipt });
}
module.exports = { check };
