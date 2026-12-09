# Hammer SWE reuse and gap assessment

Source: [PRD v1.2](prd-v1.2.md), inspected 2026-12-09 at upstream/fork base `4adeee6732a12d1540f49a4d50a38ce8c97f9a53`.
All changes stay in this ECC fork. Copyright, MIT license, attribution, and useful upstream agents/workflows remain intact. No DFS implementation is authorized.

| Existing component | Capability / requirement coverage | Demonstrated gap | Treatment and rationale |
| --- | --- | --- | --- |
| `skills/intent-driven-development/SKILL.md` | BA acceptance brief, scope, examples, assumptions, minimal consequential questions | No enforced JSON handoff, Gherkin or downstream release | Compose unchanged content with Hammer artifact contract; no BA agent |
| `agents/spec-miner.md` | Existing behavior, invariants, test anchors for brownfield investigation | Cannot specify desired new business behavior; restricted output locations | Optional evidence source only, preserve restrictions |
| `commands/plan-prd.md`, `docs/PLAN-PRD-PATTERN.md` | Problem-first requirements and durable requirements→plan staging | Four mandatory question gates / skippable phases differ from PRD | Reuse artifact convention; do not invoke incompatible gate logic |
| `agents/architect.md` | Component/data boundaries, alternatives, interfaces, security/performance | No exact reviewed requirements binding | Reuse original body as design input, no replacement agent |
| `agents/planner.md` | Ordered bounded tasks, dependencies, files, risks/test strategy | No reviewed design binding | Compose alongside Architect in one logical planning stage |
| `skills/tdd-workflow/SKILL.md` | RED/GREEN/refactor, relevant tests, coverage | No durable lifecycle / evidence identity; UI examples not universal | Reuse for development; choose CLI/backend checks when appropriate |
| `agents/code-reviewer.md` | Concrete evidence-based findings and severity, zero-findings review | Code-only emphasis; HIGH warning is weaker than PRD | Compose unchanged body with mandatory requirements/design checks and HIGH/CRITICAL blocking |
| `skills/verification-loop/SKILL.md` | Build, types, lint, tests, security, diff inspection | Not a gate validator; no artifact-bound evidence | Compose for independent verification |
| `skills/orch-pipeline/SKILL.md` | Research/reuse→plan→TDD→review composition | Prose state; phase skipping; different user gates | Reuse selected components only; preserve original workflow |
| `skills/plan-orchestrate/SKILL.md` | Scope-aware command router | Explicitly generative, not executable lifecycle | Reference only; cannot implement gate enforcement |
| `skills/team-agent-orchestration/SKILL.md`, `scripts/lib/orchestration-session.js` | Owner/scope/evidence handoff vocabulary, persisted worker inspection | Kanban/tmux snapshots do not enforce lifecycle | Reuse contracts, no new dashboard, worktree manager or tmux requirement |
| `workflows/orch-review.workflow.js` | Evidence-based multi-dimension review segment | Claude pilot API; outer gates remain in chat; no independent Codex lifecycle | Reuse review principles without requiring pilot Workflow API |
| `scripts/lib/state-store/file-lock.js` | Exclusive owned file lock with bounded wait | No task CAS, stage validation or artifact binding | Reuse directly for short transactions |
| `scripts/lib/context-profile-store-fs.js`, `context-profile-support.js` | Guarded reads/writes, atomic JSON, hashing, relative path validation | Carrier-specific higher-level state does not model SWE lifecycle | Reuse primitives directly; add narrow task reducer/store |
| `scripts/lib/state-store/index.js` | SQLite sessions, skills, work items | Home-scoped mutable database not canonical version-controlled artifacts | Preserve; no new database/dependency |
| `skills/operator-approval-loop/SKILL.md` | Exact-hash approval and append-only decision concepts | External obligation/delivery domain differs | Reuse concepts, not its schemas/domain authority |
| `.codex/config.toml`, `.codex/agents/reviewer.toml` | Native role configuration | Six workers/model pin conflicts with <=3/model inheritance; broad existing setup | Preserve files; native project skill dispatches selected inherited-model contexts |
| `.claude-plugin/plugin.json`, `.codex-plugin/plugin.json` | Full ECC integration | Loads unrelated components; unnecessary global installation | Preserve; install only a native project-local Hammer skill and selected definition snapshots |

## Justified additions

- **One shared skill and artifact templates**: no existing surface combines mandatory Hammer contracts, sequential dispatch, edition isolation and all three independent review gates. It composes six existing definitions, not new specialist agent files.
- **One narrow lifecycle reducer/store and CLI**: no inspected component rejects skipped gates, stale hashes, self-approval, unbounded retries, stale evidence, or overlapping task writes. Reuse existing safe I/O and lock primitives; no framework/server/database.
- **A small project installer**: native skill discovery paths differ (`.agents/skills` versus `.claude/skills`). It must preserve existing files, freeze selected source definitions, record edition/runtime/config/repository/entrypoint and refuse runtime switching. Generated definition snapshots are justified by active-policy stability, carry provenance and upstream attribution, and are not hand-maintained new agents.
- **Tests and isolated sample driver**: existing suites do not exercise Hammer transitions or runtime editions. Simulated validation must be labeled separately from live model execution.

## Upstream policy

Keep Hammer-specific code under `scripts/lib/hammer-swe`, docs under `docs/hammer-swe`, and one canonical skill under `skills/hammer-swe`. Updating a product's pinned source definitions requires explicit review/reinstallation in a new configuration, never silently refresh an active task. Do not change global settings, auto-merge or deploy. Existing native config remains authoritative for host permissions; Hammer grants no extra tools.
