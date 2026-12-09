#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const api = require('./lib/hammer-swe');
const io = require('./lib/context-profile-store-fs');
function json(argument) { return JSON.parse(argument === '-' ? fs.readFileSync(0, 'utf8') : io.read(path.resolve(argument)).toString('utf8')); }
function main(args) {
  const [command, project, id, input] = args;
  if (command === 'help' || !command) return { usage: ['setup PROJECT EDITION RUNTIME_VERSION', 'create PROJECT OPTIONS_JSON|-', 'status PROJECT TASK_ID', 'act PROJECT TASK_ID EVENT_JSON|-', 'check PROJECT TASK_ID EVENT_JSON|-'], note: 'Use native /hammer-swe within the selected tool. Mutations require expectedRevision, edition and actual actor context. See docs/hammer-swe/README.md.' };
  const root = path.resolve(project);
  if (command === 'setup') return api.setup(root, { edition: id, runtimeVersion: input });
  if (command === 'create') return api.create(root, json(id));
  if (command === 'status') { const s = api.load(root, id); return api.act(root, id, { type: 'resume', expectedRevision: s.revision, edition: s.edition, actor: { role: 'coordinator', context: 'status' } }); }
  if (command === 'act') return api.act(root, id, json(input));
  if (command === 'check') return api.check(root, id, json(input));
  throw new Error('Unknown Hammer command; use help');
}
if (require.main === module) {
  try { process.stdout.write(`${JSON.stringify(main(process.argv.slice(2)), null, 2)}\n`); }
  catch (error) { process.stderr.write(`Hammer SWE: ${error.message}\n`); process.exitCode = 1; }
}
module.exports = { main };
