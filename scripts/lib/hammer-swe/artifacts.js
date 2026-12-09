'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const io = require('../context-profile-store-fs');
const { digestObject } = require('../context-profile-support');
const c = require('./contracts');
function git(root, args) { return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }); }
function repository(root) {
  io.inspect(root); const resolved = fs.realpathSync(root);
  c.demand(git(resolved, ['rev-parse', '--show-toplevel']).trim() === resolved, 'Target must be a Git repository root');
  return resolved;
}
function codeIdentity(root) {
  const tracked = git(root, ['ls-files', '--stage', '-z']).split('\0').filter(Boolean);
  c.demand(!tracked.some(v => v.startsWith('160000 ')), 'Git submodules are unsupported');
  const paths = [...new Set(git(root, ['ls-files', '--cached', '--others', '--exclude-standard', '-z']).split('\0').filter(Boolean))]
    .filter(p => !p.startsWith('.hammer/')).sort();
  const files = paths.map(relative => {
    c.safePath(root, relative);
    let absolute = root; let stat;
    // Inspect each component before classifying a missing path. Never infer
    // ENOENT from human-readable errors: filenames themselves can say "missing".
    for (const part of relative.split('/')) {
      absolute = path.join(absolute, part);
      stat = io.inspect(absolute, true).stat;
      if (!stat) return { path: relative, deleted: true };
    }
    c.demand(stat.isFile() && stat.nlink === 1, 'Code identity requires regular files without links');
    return { path: relative, digest: io.hash(io.read(absolute)), mode: stat.mode & 0o111 ? '100755' : '100644' };
  });
  return { files, digest: digestObject(files) };
}
function snapshot(root, id, source, content, context, { version, dependencies = {} }) {
  const bytes = io.read(c.safePath(root, source)); const digest = io.hash(bytes);
  c.demand(digestObject(JSON.parse(bytes.toString('utf8'))) === digestObject(content), 'Artifact changed during validated snapshot');
  const object = `.hammer/work/${id}/objects/${digest}.json`;
  io.ensureParents(root, object);
  const absolute = c.safePath(root, object);
  if (!fs.existsSync(absolute)) io.writeExclusive(absolute, bytes);
  else c.demand(io.hash(io.read(absolute)) === digest, 'Immutable artifact object changed');
  return { version, source, digest, object, content, context, dependencies };
}
function signature(root, state) {
  return { ...Object.fromEntries(Object.entries(state.artifacts).filter(([k]) => k !== 'code').map(([k, a]) => [k, a.digest])), code: codeIdentity(root).digest };
}
function changed(root, state) {
  for (const key of ['requirements', 'design', 'plan', 'code']) {
    const a = state.artifacts[key]; if (!a) continue;
    try {
      if (key === 'code') { if (codeIdentity(root).digest !== a.digest) return key; }
      else if (io.hash(io.read(c.safePath(root, a.source))) !== a.digest || io.hash(io.read(c.safePath(root, a.object))) !== a.digest) return key;
    } catch (_error) { return key; }
  }
  return null;
}
module.exports = { git, repository, codeIdentity, snapshot, signature, changed };
