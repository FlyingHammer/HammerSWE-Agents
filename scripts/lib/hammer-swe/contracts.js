'use strict';
const { validateRelativePath, digestObject } = require('../context-profile-support');
const io = require('../context-profile-store-fs');
const path = require('node:path');
function demand(condition, message) { if (!condition) throw new Error(message); }
function text(value, name) { demand(typeof value === 'string' && value.trim().length > 0 && value.length <= 10000, `Invalid ${name}`); }
function list(value, name, nonempty = false) { demand(Array.isArray(value) && (!nonempty || value.length > 0), `Invalid ${name}`); }
function proseList(value, name, nonempty = false) { list(value, name, nonempty); value.forEach(v => text(v, name)); }
function ids(value, allowed, name) {
  proseList(value, name, true); demand(new Set(value).size === value.length && value.every(v => allowed.includes(v)), `Unknown or duplicate ${name}`);
}
function safePath(root, relative) {
  validateRelativePath(relative);
  demand(!relative.split('/').includes('.git'), 'Git metadata path forbidden');
  return path.join(root, relative);
}
function inputPath(root, id, relative) {
  safePath(root, relative);
  demand(relative.startsWith(`.hammer/work/${id}/inputs/`), 'Artifact input path must be task-local under inputs');
  return relative;
}
function validateRequirements(doc) {
  proseList(doc.goals, 'requirements goals', true); proseList(doc.scope, 'requirements scope', true);
  for (const key of ['exclusions', 'assumptions', 'evidence', 'openDecisions']) proseList(doc[key], key);
  demand(doc.openDecisions.length === 0, 'Open consequential decisions block requirements; escalate to owner');
  list(doc.criteria, 'criteria', true); const seen = new Set();
  for (const c of doc.criteria) {
    text(c.id, 'criterion ID'); demand(!seen.has(c.id), 'Duplicate criterion ID'); seen.add(c.id);
    for (const field of ['given', 'when', 'then', 'verification']) text(c[field], `criterion ${field}`);
  }
}
function validateDesign(doc, requirements) {
  demand(doc.requirements === requirements.digest, 'Design requirements revision mismatch');
  const criteria = requirements.content.criteria.map(c => c.id);
  ids(doc.coverage, criteria, 'design coverage'); demand(doc.coverage.length === criteria.length, 'Design must cover every criterion');
  for (const key of ['components', 'interfaces', 'dataFlows', 'decisions', 'nonfunctional']) proseList(doc[key], `design ${key}`, true);
}
function validatePlan(doc, requirements, design) {
  demand(doc.requirements === requirements.digest && doc.design === design.digest, 'Plan input revision mismatch');
  proseList(doc.testStrategy, 'plan testStrategy', true); proseList(doc.risks, 'plan risks'); list(doc.tasks, 'plan tasks', true);
  const criteria = requirements.content.criteria.map(c => c.id); const seen = new Set(); const covered = new Set();
  for (const task of doc.tasks) {
    text(task.id, 'plan task ID'); demand(!seen.has(task.id), 'Duplicate task ID');
    ids(task.criteria, criteria, 'task criteria'); task.criteria.forEach(c => covered.add(c));
    proseList(task.files, 'task files', true); task.files.forEach(validateRelativePath);
    list(task.dependencies, 'task dependencies'); demand(task.dependencies.every(id => seen.has(id)), 'Task dependencies must refer to earlier tasks');
    text(task.verification, 'task verification'); seen.add(task.id);
  }
  demand(covered.size === criteria.length, 'Plan must cover every criterion');
}
function targets(state) { return Object.fromEntries(Object.entries(state.artifacts).map(([k, a]) => [k, a.digest])); }
function exactTargets(state, value) { demand(digestObject(value) === digestObject(targets(state)), 'Reviewed artifact targets/revisions mismatch'); }
function validateFindings(report, state) {
  text(report.summary, 'review summary'); list(report.findings, 'review findings'); const seen = new Set();
  for (const f of report.findings) {
    for (const key of ['id', 'requirement', 'artifact', 'owner', 'scenario', 'evidence', 'resolution']) text(f[key], `finding ${key}`);
    demand(!seen.has(f.id), 'Duplicate finding ID'); seen.add(f.id);
    const previous = state.findings.find(item => item.id === f.id);
    if (previous) demand(['artifact', 'requirement', 'owner', 'severity', 'consequential'].every(key => previous[key] === f[key]), 'Existing finding identity/severity cannot be silently retargeted or downgraded');
    const historicalDisposition = previous && f.disposition !== 'open';
    demand(historicalDisposition || state.artifacts.requirements.content.criteria.some(c => c.id === f.requirement), 'Unknown finding requirement');
    demand(['requirements', 'design', 'plan', 'code'].includes(f.artifact) && state.artifacts[f.artifact], 'Unknown finding artifact');
    const expectedOwner = { requirements: 'ba', design: 'planner', plan: 'planner', code: 'developer' }[f.artifact];
    demand(f.owner === expectedOwner, 'Finding owner must match artifact responsibility');
    demand(['critical', 'high', 'medium', 'low'].includes(f.severity), 'Invalid finding severity');
    demand(['open', 'resolved', 'accepted'].includes(f.disposition), 'Invalid finding disposition');
    demand(typeof f.consequential === 'boolean', 'Finding consequential flag required');
    if (report.verdict === 'approved') {
      demand(f.disposition !== 'open', 'Unresolved finding blocks approval');
      demand(!['high', 'critical'].includes(f.severity) || f.disposition === 'resolved', 'High/critical finding cannot be deferred');
      if (f.disposition === 'accepted' && f.consequential) {
        demand(state.decisions.some(d => d.finding === f.id && d.targets === digestObject(targets(state))), 'Consequential deferral needs owner decision for exact targets');
      }
    }
  }
}
function verifyResult(root, check) {
  demand(io.hash(io.read(safePath(root, check.result))) === check.resultDigest, 'Execution evidence integrity mismatch');
}
module.exports = { demand, text, list, proseList, ids, safePath, inputPath, validateRequirements, validateDesign, validatePlan, targets, exactTargets, validateFindings, verifyResult };
