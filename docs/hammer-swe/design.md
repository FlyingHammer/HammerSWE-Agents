# Hammer SWE solution design v1

Author: main-session architecture synthesis using `agents/architect.md`; implementation planning remains the existing Planner responsibility. Traceability: H1–H11 in requirements.md.

## Architecture and alternatives

Compose existing role definitions through one canonical project skill. A dependency-free Node CLI calls a narrow reducer and store using existing guarded JSON I/O, SHA-256 helpers and exclusive file lock. Alternative: extend full ECC SQLite state-store, rejected because its home-scoped session/install model introduces database/global state and version-control mismatch. Alternative: prompts-only orch pipeline, rejected because no deterministic gates. Alternative: hosted scheduler, rejected as outside scope.

```mermaid
flowchart LR
  Native[Selected native tool skill] --> Main[Main coordinator]
  Main --> Roles[Existing BA / Architect + Planner / TDD / Reviewer]
  Main --> CLI[Local Hammer CLI]
  CLI --> Guard[Reducer + exact hash validation]
  Guard --> Store[Versioned .hammer work state / history / evidence]
```

Native adapters are discovery files, not privileged automation. Codex uses a project `.agents/skills/hammer-swe/SKILL.md`; Claude uses `.claude/skills/hammer-swe/SKILL.md`. Each is generated from shared content with edition-specific dispatch instructions. Existing global and project settings, models, hooks, plugins and permissions are untouched. Separate reviewer invocations use native fresh contexts and actual returned context IDs. Installed selected definitions are pinned copies with source digests and attribution; no new specialist agent Markdown definitions. Missing native worker support blocks approval rather than falling back to self-review.

## Persisted contracts

`.hammer/config.json`: format/config version, immutable edition, runtime version, repository root, entrypoint, source manifest, definition hashes, and complete executor policy digest (CLI, all Hammer modules and transitive reused local helper source files). Verify these hashes on every command before reading or mutating task state. Executor drift blocks the operation, including resume, until an explicitly reviewed new configuration/new task is installed; never silently refresh active policy. Tasks carry the same policy digest. `.hammer/work/<id>/state.json`: task ID, goal/materials/constraints, runtime/config snapshot, stage, artifact status, responsible/next role, optimistic revision, artifacts, author contexts, approvals, gate attempts, findings, checks, decisions/blockers, active dispatch, history. Paths are repository-relative, no symlinks/hardlinks/traversal. All artifacts/evidence/history are intended for version control; never store secrets/raw datasets.

Each document submission stores immutable canonical content, source path/hash, monotonic artifact version, author context, upstream revision bindings. Requirements JSON: goals, scope, exclusions, assumptions, evidence, openDecisions, criteria [{id,given,when,then,verification}]. Design JSON: requirements binding, coverage IDs, components, interfaces, dataFlows, decisions/alternatives, nonfunctional expectations. Plan JSON: requirements/design bindings, tasks [{id,criteria,files,dependencies,verification}], testStrategy, risks. Open consequential decisions block submission/release.

Code submission snapshots a full Git file manifest (excluding `.hammer/`), commits optional; bytes may be uncommitted. Content hashes, executable modes and membership, not HEAD alone, bind approval. Git submodules and special/linked files are explicitly unsupported and rejected rather than omitted. Requirements/design/plan source paths are `.hammer/` records. No execution commands are taken from documents automatically.

Review report: verdict (approved/changes_requested), exact artifact digests, route (requirements/planning/implementation for changes), findings [{id,requirement,artifact,severity,owner,scenario,evidence,resolution,disposition,consequential}], coverage [{id,status,evidence check IDs}], summary. Review context must differ from all artifact authors at that gate. Separate invocations at each gate. Unresolved HIGH/CRITICAL block; LOW/MEDIUM need disposition; consequential deferrals need an owner decision recorded in task state. Verification requires fresh developer and reviewer pass checks and every AC covered by a fresh passing reviewer check. Failed checks in the current verification invocation block approval.

Commands recorded by `check`: actual argv, cwd, timeout, exit status, pass/fail/not_run/unavailable, result path/hash, context, exact artifact/code identity before and after. Evidence altered after recording or code changed during checks is unusable. Output is bounded; nonzero/missing executable/timeout is not a pass. Coordinator calls it only with inspected project commands, preserving host policy.

## Transitions, invalidation and recovery

| From | Authorized operation | To |
| --- | --- | --- |
| requirements | BA submit requirements | requirements_review |
| requirements_review | independent approve / reject | planning / requirements |
| planning | Architect+Planner composed submission | plan_review |
| plan_review | independent approve / reject with route | implementation / planning or requirements |
| implementation | Developer submit code manifest | verification |
| verification | independent approve / reject with route | user_acceptance / implementation, planning or requirements |
| user_acceptance | Gary accept / request changes | completed / selected author stage |

Each review gate increments its own lifetime attempt count once per valid review report; third rejection blocks. Failed CLI validation never consumes attempts. Upstream routing invalidates downstream submissions/approvals but keeps counters/history. Artifact edits invalidate at the earliest source tier (requirements→planning→implementation); approvals and evidence downstream become unusable. Edited approved inputs require explicit new submission, never a silent new hash. User acceptance is bound to current package digests and cannot restore obsolete tests.

Mutations require expected state revision and correct edition. Reuse lock around short read/compare/validate/atomic-save operations. History lives in the same atomic state envelope as current state to avoid dual-write crash gaps, with monotonic events carrying actor, previous revision/stage/status, reason and snapshot digests. It is append-only through the API, not tamper-proof against filesystem owners. Immutable artifact snapshots are written before the atomic state commit; orphan snapshots after interruption are harmless. Checks run outside the short lock and publish by CAS; a competing transition discards stale result authority.

`resume` reconciles sources/hashes first, preserves counters/history and reports active interrupted dispatch. Explicit release names the active dispatch token and expected revision, records interruption and allows a fresh worker without repeating submissions/reviews. Old dispatch tokens cannot submit. Exclusive locks are never stolen automatically; after abnormal exit, stop users, inspect lock host/PID and remove only a confirmed stale lock following existing helper diagnostics. Unknown lock owner is a blocker. This avoids unsafe clock/TTL lock stealing.

## Nonfunctional expectations and trust

H6–H8: hash all current files before every action and after check execution; reject links/traversal, bound files/output, reject malformed JSON and inconsistent state. No shell interpolation, remote fetching from artifact text, model pin, sandbox bypass or auto-commit/merge/deploy. H1: install preflights every intended output and existing config before writing, tolerates partial identical output, never overwrites conflicting user files. Cross-edition setup/task mutation rejects. Single-writer task transactions plus CAS ensure no lost updates. No background services, package dependencies, or Docker requirements.

Store size is bounded by existing 16 MiB guarded-file reads; large product files unsupported until explicitly designed. Logs/evidence are reviewed/redacted before committing. Runtime permission enforcement belongs to host; native skill/config cannot authenticate humans or prevent owners editing state. Capability matrix labels deterministic fixture passes, installed CLI checks, live context execution and official-document checks separately.
