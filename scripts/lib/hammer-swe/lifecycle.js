'use strict';
const crypto = require('node:crypto');
const { digestObject } = require('../context-profile-support');
const c = require('./contracts');
const roles = Object.freeze({ requirements: 'ba', requirements_review: 'reviewer', planning: 'planner', plan_review: 'reviewer', implementation: 'developer', verification: 'reviewer', user_acceptance: 'user', completed: 'user' });
const tiers = Object.freeze({ requirements: 0, design: 1, plan: 1, code: 2 });
const authorTiers = Object.freeze({ requirements: 0, planning: 1, implementation: 2 });
const gates = ['requirements_review', 'plan_review', 'verification'];
function invalidate(state, route, reason) {
  const tier = authorTiers[route]; c.demand(tier !== undefined, 'Invalid revision route');
  for (const key of Object.keys(state.artifacts)) if (tiers[key] >= tier) delete state.artifacts[key];
  for (const [i, gate] of gates.entries()) if (i >= tier) delete state.approvals[gate];
  state.acceptance = null; state.active = null;
  state.stage = route;
  if (state.status !== 'blocked') state.status = 'changes_requested';
  state.nextAction = reason;
  const gate = gates[tier];
  if (state.attempts[gate] >= 3) {
    state.status = 'blocked';
    state.blockers.push({ gate, exhausted: true, reason: 'Lifetime review budget exhausted', options: ['Owner resolves scope/decisions', 'Close task or create separately scoped task'] });
  }
}
function owner(state, actor) { c.demand(actor.role === 'user' && actor.context === state.owner, `Only owner ${state.owner} acting as user may decide`); }
function bound(state, event) {
  c.demand(state.active && event.token === state.active.token, 'Active dispatch token mismatch');
  c.demand(digestObject(event.actor) === digestObject(state.active.actor), 'Dispatch context/role mismatch');
}
function dispatch(state, event) {
  c.demand(!state.active, 'An active worker already owns this task');
  c.demand(event.actor.role === roles[state.stage] && event.actor.role !== 'user', 'Role cannot dispatch in current stage');
  if (event.actor.role === 'reviewer') {
    if (state.attempts[state.stage] >= 3) {
      state.status = 'blocked'; state.blockers.push({ gate: state.stage, exhausted: true, reason: 'Lifetime review budget exhausted' }); state.nextAction = 'Escalate to owner'; return;
    }
    c.demand(!state.authors.includes(event.actor.context), 'Reviewer must be independent of every artifact author');
    c.demand(!state.reviews.some(r => r.context === event.actor.context), 'Each review requires a fresh independent context');
  }
  state.active = { token: crypto.randomUUID(), actor: event.actor, stage: state.stage, targets: c.targets(state) };
  state.status = ['requirements_review', 'plan_review', 'verification'].includes(state.stage) ? 'in_review' : 'draft';
}
function review(state, event, verifyEvidence) {
  bound(state, event); const r = event.report; c.demand(gates.includes(state.stage), 'Not a review stage');
  c.demand(r && ['approved', 'changes_requested'].includes(r.verdict), 'Invalid review verdict');
  c.exactTargets(state, r.targets); c.validateFindings(r, state);
  if (r.verdict === 'approved') {
    for (const pending of state.findings.filter(f => f.disposition === 'open' && state.artifacts[f.artifact])) {
      c.demand(r.findings.some(f => f.id === pending.id && f.artifact === pending.artifact && f.disposition !== 'open'), 'Outstanding finding requires explicit disposition and resolution evidence');
    }
  }
  if (r.verdict === 'approved' && state.stage === 'verification') verifyEvidence(r);
  if (r.verdict === 'changes_requested') {
    c.demand(r.findings.length > 0, 'Changes requested requires concrete findings');
    const earliest = Math.min(...r.findings.filter(f => f.disposition === 'open').map(f => tiers[f.artifact]));
    c.demand(Number.isFinite(earliest) && authorTiers[r.route] === earliest, 'Route must return to earliest unresolved finding owner');
    c.demand(earliest <= gates.indexOf(state.stage), 'Review cannot route forward');
  }
  const gate = state.stage; state.attempts[gate] += 1;
  state.reviews.push({ ...r, gate, attempt: state.attempts[gate], context: event.actor.context });
  const reported = new Set(r.findings.map(f => f.id));
  state.findings = [...state.findings.filter(f => !reported.has(f.id)), ...r.findings]; state.active = null;
  if (r.verdict === 'approved') {
    state.approvals[gate] = { context: event.actor.context, targets: r.targets, review: state.reviews.length - 1 };
    state.stage = { requirements_review: 'planning', plan_review: 'implementation', verification: 'user_acceptance' }[gate];
    state.status = 'approved'; state.nextAction = `Dispatch ${roles[state.stage]}`;
  } else {
    invalidate(state, r.route, r.summary);
    if (state.attempts[gate] >= 3) {
      state.status = 'blocked'; state.blockers.push({ gate, reason: 'Initial review and two re-reviews exhausted', findings: r.findings, options: ['Owner resolves scope/decisions', 'Close task or create separately scoped task'] });
      state.nextAction = 'Escalate to owner; do not reset lifetime review counters';
    }
  }
}
function coordinate(state, event) {
  if (event.type === 'release') {
    c.demand(event.actor.role === 'coordinator', 'Coordinator required');
    c.demand(state.active && event.token === state.active.token, 'Interrupted token mismatch'); c.text(event.reason, 'release reason'); state.active = null;
  } else if (event.type === 'block') {
    c.text(event.reason, 'block reason'); state.status = 'blocked'; state.active = null;
    state.blockers.push({ reason: event.reason, options: event.options || ['Owner decision required'] });
  } else if (event.type === 'unblock') {
    owner(state, event.actor); c.exactTargets(state, event.targets); c.text(event.reason, 'unblock reason');
    c.demand(state.status === 'blocked' && !state.blockers.some(b => b.exhausted || b.gate && state.attempts[b.gate] >= 3), 'Exhausted review budget cannot be unblocked');
    state.status = 'changes_requested'; state.blockers = state.blockers.map(b => ({ ...b, resolved: event.reason })); state.nextAction = 'Resume responsible role with owner decision';
  } else if (event.type === 'decision') {
    owner(state, event.actor); c.exactTargets(state, event.targets); c.text(event.finding, 'decision finding'); c.text(event.reason, 'decision reason');
    state.decisions.push({ finding: event.finding, reason: event.reason, targets: digestObject(event.targets), actor: event.actor });
  } else if (['accept', 'request_changes'].includes(event.type)) {
    owner(state, event.actor); c.demand(state.stage === 'user_acceptance', 'Acceptance requires passing verification');
    c.exactTargets(state, event.targets); c.text(event.reason, 'owner acceptance reason');
    if (event.type === 'accept') { state.stage = 'completed'; state.status = 'approved'; state.acceptance = { actor: event.actor, targets: event.targets, reason: event.reason }; }
    else invalidate(state, event.route, event.reason);
  } else c.demand(event.type === 'resume', 'Unknown lifecycle operation');
}
function apply(state, event, handlers) {
  c.text(event.actor?.context, 'actor context'); c.text(event.actor?.role, 'actor role');
  c.demand(!(state.status === 'blocked' && !['resume', 'decision', 'release', 'unblock'].includes(event.type)), 'Task blocked: owner escalation required');
  c.demand(state.stage !== 'completed' || event.type === 'resume', 'Completed task cannot advance');
  if (event.type === 'dispatch') dispatch(state, event);
  else if (event.type === 'submit') { bound(state, event); handlers.submit(state, event); }
  else if (event.type === 'review') review(state, event, handlers.verifyEvidence);
  else if (event.type === 'check') { bound(state, event); state.checks.push(event.check); }
  else coordinate(state, event);
  state.responsibleRole = state.status === 'blocked' ? 'user' : roles[state.stage];
  state.nextRole = state.responsibleRole;
  return state;
}
module.exports = { roles, tiers, gates, invalidate, bound, apply };
