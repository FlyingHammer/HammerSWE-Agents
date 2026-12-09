# Hammer SWE Agents — Product Requirements Document

Version: 1.2  
Date: December 9, 2026  
Owner: Gary McKay  
Status: Draft for implementation review  
Repository: https://github.com/FlyingHammer/HammerSWE-Agents

## 1. Purpose

Build a reusable software development team by adapting the existing ECC fork. The team turns a product request into reviewed requirements, a reviewed solution design and implementation plan, tested software, and a final acceptance package through explicit sequential handoffs.

Support two independent runtime editions: Codex and Claude Code (CC). A product project chooses one edition at setup and remains in that tool for its development workflow. There is no cross-tool task transfer, session synchronization, or coordinated execution between editions.

The first product assignment is Hammer DFS Engine: a separate backend and agent stack for projections, prediction, lineup construction, simulation, and portfolio analysis across sports. NFL is already covered elsewhere. NHL is the proposed first sport, followed by NBA, subject to data feasibility and owner prioritization.

## 2. Problems to solve

- Repeatedly explaining requirements and manually moving work between planning, implementation, and review.
- Beginning development while business rules or acceptance criteria remain ambiguous.
- Losing decisions, findings, or test evidence in conversation history.
- Treating copied agent prompts as proof of a functioning coordinated team.
- Rebuilding development practices separately for Codex and Claude Code.

Success means Gary directs scope and consequential decisions while the team manages routine handoffs, revisions, implementation, and verification.

## 3. Scope and boundaries

### Included

- Four roles: BA/Analyst, Planner (Designer / Solutions Architect), Developer, and Independent Reviewer.
- Separate project-local setup and entry points for Codex and Claude Code.
- Shared role contracts and templates where practical, with native runtime adapters.
- Requirements, design, and implementation review gates.
- Persistent task state, artifact revisions, findings, and execution evidence.
- Bounded revision loops, escalation, interrupted-task recovery, and approval invalidation.
- A verified pilot workflow in each supported runtime.

### Excluded from version 1

- Moving an active project or task between Codex and Claude Code.
- Shared live state, cross-tool chat handoffs, or simultaneous cross-tool orchestration.
- A custom dashboard, agent marketplace, or hosted orchestration service.
- Automatic merge, deployment, or changes to global user settings.
- Loading or enabling every ECC agent, skill, hook, or connector.
- DFS production implementation before the SWE workflow is validated.

## 4. Repository and reuse strategy

HammerSWE-Agents remains Gary's existing ECC fork at https://github.com/FlyingHammer/HammerSWE-Agents. All SWE team configuration and customization belongs in this repository. Do not create a replacement SWE repository, detach the fork, or rebuild ECC as a separate framework.

Reuse first is a mandatory implementation constraint. Preserve upstream licensing and attribution. Inspect existing agents, skills, workflows, coordination utilities, and runtime integrations before proposing additions. Prefer configuration, composition, and small extensions over copying or rewriting working components.

Produce an evidence-based reuse map with the existing file path, relevant capability, requirement coverage, demonstrated gap, proposed treatment (reuse, configure, extend, or create), and rationale. Every new agent, copied definition, or orchestration component must address a documented gap that existing components cannot reasonably satisfy. The Reviewer checks this justification before development. Do not invent replacements merely to match Hammer role names.

### Initial role-to-component mapping

| Logical responsibility | Reuse direction |
| --- | --- |
| BA / Analyst | Inspect existing specification and requirements workflows first; extend them for business analysis and Gherkin criteria. Create a new definition only for demonstrated gaps. |
| Designer / Solutions Architect | Reuse `agents/architect.md` for solution architecture and design. |
| Implementation planning | Reuse `agents/planner.md` within the same logical design/planning stage. |
| Developer | Reuse suitable existing implementation, testing, and feedback workflows after assessing fit; avoid carrying UI assumptions into backend tasks. |
| Independent Reviewer | Reuse `agents/code-reviewer.md` and relevant runtime configuration; extend review criteria for requirements and solution designs. |
| Coordination and handoffs | Inspect existing orchestration and state utilities; configure or extend these before introducing new machinery. |

This is an initial mapping, not a claim that all requirements are already satisfied. Verify capability and runtime support during inspection. Four logical roles do not imply four new agent files. Existing Architect and Planner agents may remain separate components serving one design/planning responsibility; merging or renaming their definitions is not required.

Keep Hammer customizations isolated where practical, preserve useful upstream components, and document how selected upstream changes are reviewed and incorporated. Upstream updates must not silently alter active project policies.

The DFS product belongs in a separate repository, provisionally named hammer-dfs-engine. This PRD does not authorize creating that repository or beginning its implementation.

## 5. Runtime editions

| Requirement | Codex edition | Claude Code edition |
| --- | --- | --- |
| Full development lifecycle | Native Codex integration | Native Claude Code integration |
| Roles and handoff contracts | Same business responsibilities | Same business responsibilities |
| Configuration and invocation | Codex-specific | Claude Code-specific |
| Permissions and hooks | Verified against supported Codex capabilities | Verified against supported Claude Code capabilities |
| Task recovery | Resume within Codex | Resume within Claude Code |
| Other runtime required | No | No |

At project setup, record the selected edition, relevant runtime version, configuration version, target repository, and task entry point. Maintain canonical shared role contracts with thin adapters or generated files where supported; avoid manually duplicated instructions that can drift.

Functional parity means equivalent stage behavior and review gates. It does not require identical hooks, commands, model choices, or internal execution mechanisms. Validate current official documentation during implementation and document limitations. Do not claim runtime compatibility solely from configuration inspection.

## 6. Team responsibilities

| Role | Owns | Required output |
| --- | --- | --- |
| BA / Analyst | Business goals, scope, domain guidance, data feasibility, assumptions, acceptance criteria | Requirements package with examples, Gherkin scenarios, open decisions, and evidence |
| Planner (Designer / Solutions Architect) | Solution design, architecture, component boundaries, data models and flows, interfaces, integration choices, nonfunctional requirements, dependencies, task decomposition, and test strategy | Solution design package with diagrams where useful, design decisions and tradeoffs, interface/data contracts, and a bounded implementation plan traceable to reviewed requirements |
| Developer | Implementation, relevant tests, defect fixes | Code revision, executed checks, results, and known limitations |
| Independent Reviewer | Requirements review, plan review, implementation review, independent verification | Evidence-based verdict and actionable findings tied to the exact reviewed revision |

The logical Planner role is the team's Designer / Solutions Architect. Implement it by composing existing ECC Architect and Planner capabilities where suitable, rather than creating a duplicate combined agent. It is not only a task scheduler. This role translates the BA's reviewed statement of what and why into a concrete design for how the solution works. It evaluates viable alternatives, records meaningful tradeoffs, and defines performance, reliability, security, and testability expectations. Interaction design is included when the product scope requires a user interface; a UI is not implied for backend or agent products. The Developer implements the reviewed design and returns material design changes to the Planner for review.

The reviewer must be a separate agent context from the artifact author at each gate. The same Reviewer role may serve different gates through separate invocations. A Developer cannot approve its own implementation.

An orchestrating main session manages state and dispatch. This is a coordination responsibility, not a fifth required specialist role. Use sequential dispatch by default. Parallel work is allowed only for independent subtasks, with no more than three concurrent worker agents unless Gary authorizes more. Four logical roles do not require four simultaneous agents.

Inherit the user's selected model unless explicitly configured otherwise. Use the least permissions each responsibility requires; implementation must respect the host's permission policies.

## 7. Lifecycle and gates

1. BA prepares requirements.
2. Reviewer evaluates requirements. Findings return to BA; approval releases solution design and planning.
3. The design/planning stage uses the existing Architect for solution design and the existing Planner for the implementation plan, adapting only identified gaps. Both outputs belong to the logical Planner / Designer / Solutions Architect responsibility.
4. Reviewer evaluates the solution design and plan for requirements coverage, interface and data consistency, nonfunctional expectations, feasibility, and testability. Design findings return to Planner; requirements gaps return to BA. Approval of both artifacts releases development.
5. Developer implements and runs relevant checks.
6. Reviewer independently evaluates the code, acceptance coverage, and test evidence, running appropriate checks.
7. Defects return to Developer. Design gaps return to Planner. Requirements gaps return to BA.
8. Passing verification produces a package awaiting Gary's acceptance.
9. Gary accepts the result or requests changes. Acceptance does not imply permission to merge or deploy.

At each gate, allow an initial review plus at most two revision/re-review rounds. If unresolved after the second round, mark the task blocked and escalate. A defect repair or tool restart must not silently reset that counter. Consequential business decisions, material scope changes, unavailable required data, and conflicting requirements also require escalation.

Routine implementation choices do not require Gary's permission. Clarify missing information when it prevents reliable progress, and continue independent work where possible.

## 8. Handoff and state contract

Separate lifecycle stage from artifact status. Example stages: requirements, requirements_review, planning, plan_review, implementation, verification, user_acceptance, completed. Example statuses: draft, in_review, changes_requested, approved, blocked.

Each task and handoff records:

- Task ID, selected runtime edition, current stage, responsible role, and next role.
- Requirements, solution design, and implementation plan versions; artifact paths and immutable revisions or content hashes.
- Applicable acceptance criteria and their evidence status.
- Review verdict, reviewed artifact identifiers, findings, severity, owner, and disposition.
- Commands actually executed, execution location, exit status, and relevant result references.
- Assumptions, unresolved decisions, blockers, revision counters, and next action.
- Append-only transition history identifying the actor and prior state.

Store durable artifacts and state in version-controlled project files. Record where evidence resides; exclude secrets and unnecessary raw datasets from Git. Chat history is supplementary.

Implement deterministic validation for gate prerequisites and transitions. Reject skipped gates, mismatched revisions, invalid states, and unauthorized self-approval. Prompts alone are insufficient gate enforcement. Use the simplest local mechanism that satisfies these requirements.

When an approved artifact's tracked content changes, invalidate that approval and affected downstream approvals. Preserve history, return to the earliest affected gate, and record the reason. Previously passing tests are not evidence for untested changed code.

## 9. Review and testing policy

- Reviews evaluate concrete behavior against requirements, not arbitrary agent scores.
- Findings identify the affected requirement or artifact, failure scenario, evidence, and required resolution.
- A clean review with zero findings is valid.
- Unresolved critical/high findings or unmet acceptance criteria block approval. Lower-severity findings require an explicit disposition; consequential deferrals go to Gary.
- Run tests appropriate to the change, including transition and integration tests for the coordination mechanism.
- Distinguish pass, fail, not run, and unavailable. Never fabricate execution evidence.
- Review software correctness separately from statistical model quality.

For forecast products, passing implementation tests does not establish predictive usefulness, profitable play, or positive expected value. Define baseline comparisons and held-out evaluation criteria before model acceptance.

## 10. Setup, recovery, and operation

Provide separate startup instructions for each edition and one clear task-entry workflow within each tool. The user supplies the product goal, target repository, scope constraints, and relevant materials.

On restart within the chosen runtime, read persisted state, verify artifact identities, detect interrupted work, and resume from the earliest valid stage. Do not repeat completed writes or reviews blindly. Prevent overlapping processes from advancing the same task; reject stale state updates and require reconciliation.

Use project-local configuration. Do not overwrite existing user settings, automatically install unrelated integrations, weaken sandbox controls, or require the other runtime. Document required dependencies and tested versions. When operating on an external product repository, retain its applicable project rules and keep product deliverables there.

## 11. Acceptance criteria

### AC1 — Independent edition setup

Given a fresh project selecting Codex or Claude Code, when configured, then its complete workflow runs without requiring the other tool, changing global settings, or loading unrelated ECC components.

### AC2 — Requirements revision

Given a requirement with an ambiguous acceptance condition, when reviewed, then the Reviewer routes a concrete finding to BA and planning remains blocked until the revised artifact passes review.

### AC3 — Design gate

Given approved requirements and an unreviewed solution design or implementation plan, when development is requested, then transition validation rejects it until the exact revisions of both artifacts are approved. The design must define relevant component boundaries, interfaces, data flows, design decisions, and nonfunctional expectations, with traceability to requirements; a task list alone does not satisfy this gate.

### AC4 — Defect loop

Given an implementation with a seeded failing behavior, when independently verified, then the Reviewer returns it to Developer; repair and successful re-verification are required before user acceptance.

### AC5 — Revision limit

Given a gate still failing after two revision/re-review rounds, when another automatic revision is requested, then the task is blocked and escalated with findings and decision options.

### AC6 — Approval invalidation

Given approved requirements, solution design, implementation plan, or code, when tracked content changes, then the applicable approval and dependent approvals are invalidated and stale evidence cannot release the next stage.

### AC7 — Recovery and concurrency

Given an interrupted task, when resumed in its selected tool, then stage, counters, findings, and valid approvals are recovered. A stale or competing transition is rejected without losing history.

### AC8 — Reviewer independence and evidence

Given an author's attempt to self-approve or a review referencing the wrong revision, when submitted, then approval is rejected. Checks not executed are explicitly marked unverified.

### AC9 — Complete delivery

Given passing requirements, solution design and plan, implementation, and verification gates, when delivered, then Gary receives a traceable acceptance package. Completion requires his acceptance; merge and deployment remain separate actions.

### AC10 — Independent runtime validation

Given isolated sample projects for each edition, when live validation is available, then each demonstrates AC1–AC9 independently and its configuration satisfies AC11. If a runtime is unavailable, report configuration checks separately and mark live support unverified. Do not claim both editions proven until both have execution evidence.

### AC11 — Reuse and repository discipline

Given the existing HammerSWE-Agents fork, when the team implementation is planned and reviewed, then SWE changes remain in that fork and each required capability is mapped to existing components before additions are proposed. Every new or copied agent or coordination component has a documented gap and reviewed justification. Existing Architect and Planner components can fulfill the logical design/planning role without being merged, renamed, or duplicated. A proposal that recreates covered capabilities or creates a replacement SWE repository fails review.

## 12. Delivery milestones

| Milestone | Exit evidence |
| --- | --- |
| M1: Inspect and specify | Reviewed evidence-based reuse map with exact component paths and gap justifications, reviewed requirements, capability matrix, tested-version plan |
| M2: Configure and extend workflow | Four logical roles composed from reusable ECC components, justified additions only, edition adapters, state validation, templates, and startup documentation in the existing fork |
| M3: Verify independently | Passing transition/integration checks and isolated live demonstrations for both editions, or explicit outstanding validation blockers |
| M4: Accept SWE team | Gary accepts the reviewed package and any documented limitations |
| M5: Scope DFS pilot | BA requirements and data feasibility assessment for the first sport in the separate product repository |

## 13. First product assignment: Hammer DFS Engine

### Product intent

Develop a private DFS stack operated through agents, APIs, files, and reports. Projection and prediction modeling is a major workstream. External projections may serve as benchmarks or optional inputs, but must not silently replace the modeling objective.

### Required capability areas

| Capability | Responsibility |
| --- | --- |
| Data ingestion | Historical/current results, salaries, schedules, injuries, roles, source timestamps, and player identity resolution |
| Projection models | Sport-specific expected statistics and site-specific fantasy points |
| Outcome models | Uncertainty, ceiling probabilities, and correlated outcomes |
| Strategy playbooks | Explicit, configurable sport and contest guidance, separate from forecasts |
| Pool analysis | Value, ownership where available, uncertainty, and exposure implications |
| Lineup construction | Roster legality, salary constraints, uniqueness, stacking, locks, exclusions, and exposures |
| Simulation and selection | Reproducible scenarios, candidate evaluation, and contest-aware portfolio selection |
| Audit and reporting | Validated contest exports, lineup reports, exposures, portfolio metrics, and simulation statistics |
| Evaluation | Time-aware historical evaluation, baselines, calibration, and tracked limitations |

Share infrastructure across sports and sites; isolate scoring, roster requirements, forecasting features, correlations, and strategy in adapters. Support DraftKings and FanDuel progressively through scoped milestones rather than assuming every format at launch.

For NBA, assess minutes, production rates, role, usage, and availability. Apply chalk, value, exposure, and selective stacking preferences in the strategy layer after forecasts. For NHL, assess ice time, lines, power-play usage, shots, scoring, and goalie outcomes.

Use deterministic, tested code for calculations, optimization, constraint validation, and simulation. Agents research, coordinate, interpret, and assess. Never manufacture projections, ownership, simulations, or portfolio scores to fill missing data.

Before implementation, BA must resolve historical data feasibility, permitted access, costs, projection approach, model benchmarks, lineup uniqueness policy, metric definitions, and measurable pilot acceptance thresholds with Gary. Evaluate forecasts on unseen later slates using only information available at the prediction timestamp.

## 14. Risks and measures of success

| Risk | Control |
| --- | --- |
| Runtime feature differences | Separate adapters, verified capability matrix, independent execution tests |
| Endless review loops | Explicit ownership, bounded revisions, evidence-based escalation |
| Superficial approvals | Independent reviewer context, exact artifact binding, enforced transitions |
| Excessive token cost | Focused context, sequential dispatch, limited worker concurrency |
| Upstream configuration conflicts | Isolated customizations, reviewed updates, project-local setup |
| Duplicating existing ECC capabilities | Mandatory reuse map, gap justification, composition before new agents, and AC11 review |
| Poor forecasts despite valid code | Separate predictive evaluation with timestamped inputs and baselines |

Track gate pass rates, revision counts, unresolved blockers, owner interventions, runtime failures, task elapsed time, and available usage/cost evidence. Establish a baseline in the pilot; do not invent improvement targets before measurement. The release threshold is passing required acceptance checks and Gary's acceptance, with runtime limitations disclosed.
