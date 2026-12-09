#!/usr/bin/env node
'use strict';

// Thin project bootstrap: delegate all native files and conflict checks to ECC's
// existing Hammer setup. No downloads, global settings or model overrides.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { setup } = require('./scripts/lib/hammer-swe/setup');

const USAGE = `Usage: node /path/to/HammerSWE-Agents/install-hammer-swe.js codex|claude [PROJECT] [--init-git]

PROJECT defaults to your current directory and must be a Git repository root.
--init-git explicitly initializes Git in an existing new project directory.
Requires Node.js >=18, Git, and the selected tool on PATH.
Example: node /path/to/HammerSWE-Agents/install-hammer-swe.js codex . --init-git
`;
function parse(args) {
  if (args.length === 1 && ['--help', '-h'].includes(args[0])) return { help: true };
  if (args.some(arg => arg.startsWith('-') && arg !== '--init-git')) throw new Error(`Unknown option. ${USAGE}`);
  const positional = args.filter(arg => arg !== '--init-git');
  if (positional.length < 1 || positional.length > 2 || !['codex', 'claude'].includes(positional[0])) throw new Error(USAGE);
  return { edition: positional[0], project: positional[1], initGit: args.includes('--init-git') };
}
function execute(run, file, args, cwd) {
  return run(file, args, { cwd, encoding: 'utf8', shell: false, timeout: 10000, maxBuffer: 65536 });
}
function runtimeVersion(run, edition, root) {
  const result = execute(run, edition, ['--version'], root);
  if (result.error || result.status !== 0 || !result.stdout?.trim()) {
    throw new Error(`Cannot read ${edition} --version. Install the selected tool and make it available on PATH, then retry.`);
  }
  return result.stdout.trim();
}
function ensureGit(run, root, initGit) {
  const result = execute(run, 'git', ['rev-parse', '--show-toplevel'], root);
  if (result.error) throw new Error('Cannot run Git. Install Git and make it available on PATH.');
  if (result.status === 0) {
    if (fs.realpathSync(result.stdout.trim()) !== fs.realpathSync(root)) throw new Error('Run setup from the Git repository root, or pass that root as PROJECT.');
    return;
  }
  if (!/not a git repository/i.test(result.stderr || '')) throw new Error('Cannot inspect Git repository. Resolve Git permissions/configuration and retry.');
  if (!initGit) throw new Error('Project is not a Git repository. Run git init or explicitly add --init-git.');
  const initialized = execute(run, 'git', ['init', root], root);
  if (initialized.error || initialized.status !== 0) throw new Error('Git initialization failed; no Hammer configuration was installed.');
}
function install(args, { cwd = process.cwd(), run = spawnSync } = {}) {
  const options = parse(args);
  if (options.help) return USAGE;
  if (Number(process.versions.node.split('.')[0]) < 18) throw new Error('Node.js >=18 is required.');
  const root = path.resolve(cwd, options.project || '.');
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) throw new Error('PROJECT must be an existing directory. Create it first and retry.');
  const version = runtimeVersion(run, options.edition, root);
  ensureGit(run, root, options.initGit);
  const config = setup(root, { edition: options.edition, runtimeVersion: version });
  return `Hammer SWE configured for ${config.edition} in ${config.repository}.\nOpen this project in ${config.edition === 'codex' ? 'Codex' : 'Claude Code'} and invoke /hammer-swe.\nExisting settings were preserved. No global configuration was changed.\n`;
}
if (require.main === module) {
  try { process.stdout.write(install(process.argv.slice(2))); }
  catch (error) { process.stderr.write(`Hammer SWE install: ${error.message}\n`); process.exitCode = 1; }
}
module.exports = { install };
