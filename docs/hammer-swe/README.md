# Hammer SWE team — setup and operation

Hammer composes ECC's existing BA acceptance workflow, Architect, Planner, TDD and Reviewer into an enforced local lifecycle. [Reuse map](reuse-map.md), [requirements](requirements.md), [solution design](design.md), [implementation plan](implementation-plan.md), and [predevelopment review](predevelopment-review.json) explain scope and additions. Upstream ECC licensing/attribution remain intact. No DFS product is implemented.

## Prerequisites

- Git, Node.js >=18; validated here with Node 24.22.3, Git and Codex host collaboration. No new runtime package dependencies or server.
- A Git product checkout, with its own applicable project rules. Use the existing checkout; a cloud task is already isolated. Do not create worktrees unless explicitly requested.
- Exactly one selected native tool. Codex CLI 0.172.0-alpha.2 is installed here; standalone CLI initialization was blocked by a read-only host home. Claude Code is absent. See [validation](validation.md) for the exact evidence and limitations.
- Native independent worker contexts must be available. If the tool/version cannot create them, independent gates remain unverified; never replace a reviewer with the author.

Keep this Hammer fork checkout available at its installed location. Active projects pin its complete CLI/helper/definition policy source hashes. Updating or relocating it blocks old tasks rather than silently changing policy; retain a reviewed immutable checkout for long-running projects. No service starts and no global settings change.

## Choose an independent edition

From your new product project directory, run one command using your Hammer checkout's actual path:

```bash
# Codex project
node /path/to/HammerSWE-Agents/install-hammer-swe.js codex

# OR Claude Code project
node /path/to/HammerSWE-Agents/install-hammer-swe.js claude
```

The script detects the selected tool's actual version and uses the current directory. You can also pass a project path (quote paths containing spaces):

```bash
node /path/to/HammerSWE-Agents/install-hammer-swe.js codex "/path/to/my project"
```

For a new directory that is not yet a Git repository, explicitly initialize Git during setup:

```bash
node /path/to/HammerSWE-Agents/install-hammer-swe.js codex . --init-git
```

Create the project directory first. The installer requires Node.js >=18, Git and the selected tool on PATH; it does not download tools or change global settings. It refuses nested repository setup, missing tool versions, conflicting files and edition switches. Identical installation can be repeated safely. From the Hammer checkout, the equivalent shortcut is `npm run hammer:install -- codex /path/to/project`. Use `node install-hammer-swe.js --help` for usage. Linux subprocess execution is tested; Windows tool wrappers and native runtime discovery remain subject to the existing runtime limitations.

The underlying `node scripts/hammer-swe.js setup PROJECT EDITION RUNTIME_VERSION` command remains available for controlled automation. The new script supplies those arguments automatically.

Use the installed tool's actual version, not an invented compatibility label. Setup creates only the selected `.agents/skills/hammer-swe/SKILL.md` (Codex) or `.claude/skills/hammer-swe/SKILL.md` (Claude), `.hammer/config.json`, six pinned selected definition bodies, four templates and ECC license attribution. It does not overwrite existing skills/settings or load unrelated plugins/hooks/connectors. An identical repeat is safe; conflicts and switching an existing project to the other edition fail. Do not edit hashes to force compatibility.

The skill is a native discovery entrypoint, not a custom privileged agent launcher. Invoke `/hammer-swe` inside the selected tool, supplying the product goal, target repo, scope constraints and materials. The installed shared skill tells the native main session how to dispatch existing capabilities, persist contracts and call the validator. It inherits the selected model and host permissions. At most three workers may run; sequential dispatch is the default. No other runtime is required or invoked. Native skill discovery and actual effective permissions still depend on the installed tool and trusted-project settings; inspect those without overwriting user settings.

## Engineering routines

For performance-sensitive work or complex technical changes, apply the [engineering routines](engineering-routines.md) as explicit task materials in either native edition. They provide bounded benchmark-led optimization and concise, source-grounded explanations with independent verification. Invoke them only when relevant; they supplement the existing gates without updating the pinned skill or installer, scheduling execution, or authorizing release. Simple fixes use the usual checks and PR summary.

## Files and policy

```text
.hammer/config.json                edition, runtime/config version, repository, pinned policy
.hammer/definitions/               selected attributed ECC bodies, model frontmatter removed
.hammer/templates/                 requirements, design, plan, review JSON examples
.hammer/work/ID/state.json         atomic current state and append-only API transition history
.hammer/work/ID/inputs/*.json       author inputs, edited through explicit revisions
.hammer/work/ID/objects/HASH.json   immutable source snapshots
.hammer/work/ID/evidence/UUID.txt   bounded actual command output and errors
```

These are durable product project files, intended for Git. Check ignore rules (`git check-ignore`), inspect/redact results, and commit the configuration, selected definitions and task artifacts/evidence with the product work. Never commit credentials or raw datasets. Runtime lock files ending `.ecc-state.lock` are ephemeral; never commit a live lock. Preserve the product's existing rules and user changes.

The code manifest covers all tracked and nonignored untracked regular files outside `.hammer/`, with executable modes and deleted-file entries. Ignored build outputs are not code deliverables. Symbolic/hard links, special files and Git submodules are rejected. Individual managed reads are bounded to 16 MiB; large datasets/binaries belong outside this workflow. Keep task evidence focused to avoid unbounded state growth.

## CLI contract

Run `node "$HAMMER_CLI" help`. JSON payloads are passed as a filename or `-` for stdin; shell strings in artifacts are never executed automatically.

```bash
node "$HAMMER_CLI" create "$PWD" task-options.json
node "$HAMMER_CLI" status "$PWD" T1
node "$HAMMER_CLI" act "$PWD" T1 event.json
node "$HAMMER_CLI" check "$PWD" T1 check.json
```

Creation payload:

```json
{"id":"T1","goal":"Observable product goal","owner":"Gary","constraints":["No merge or deployment"],"materials":["docs/product-request.md"]}
```

Mutation envelope (use current revision and actual native context ID):

```json
{"type":"dispatch","edition":"codex","expectedRevision":0,"actor":{"role":"ba","context":"ACTUAL_NATIVE_CONTEXT_ID"}}
```

Each mutation returns complete persisted state. `status` also reconciles identities and increments the state revision; always use its returned revision. Do not blindly replay stale writes. A dispatch returns an ownership token; use that exact token, actor and newest expectedRevision on submission/review/check.

| Operation | Additional payload | Required actor / effect |
| --- | --- | --- |
| `dispatch` | none | Current BA, Planner, Developer or NEW independent reviewer; one active token |
| `submit` | `token`, `sources` | Bound author; task-local JSON requirement source, design+plan sources, or empty map for code manifest |
| `review` | `token`, `report` | Bound independent reviewer; exact targets, findings/dispositions and verdict |
| `release` | `token`, `reason` | Coordinator, only after confirming interrupted worker stopped |
| `block` | `reason`, optional `options` | Escalate consequential ambiguity/data/permissions; preserves counters |
| `decision` | `finding`, `targets`, `reason` | Actual owner, exact-revision consequential deferral |
| `unblock` | `targets`, `reason` | Actual owner, ordinary decision/data blocker only; never replenishes review budget |
| `request_changes` | `targets`, `route`, `reason` | Actual owner at user acceptance; returns to earliest responsible stage |
| `accept` | `targets`, `reason` | Actual owner at user acceptance; completes exact current package, no merge/deploy |
| `resume` | none | Reconcile interrupted state and artifact identities without repeating work |

Use actor `{role:"user",context:"Gary"}` only after Gary actually made the decision. It is an auditable local record, not authenticated identity. Filesystem owners and the native coordinator are trusted; a local JSON tool cannot cryptographically prove who authored a document or whether a user actually consented.

## Artifact and review handoffs

Use `.hammer/templates` and the installed skill. Requirements include goals/scope/exclusions/assumptions/evidence/open decisions and stable Given/When/Then criteria. Design must include complete AC coverage, components, interfaces/data flows, alternatives/tradeoffs and nonfunctional expectations. Plan includes exact requirements/design digests, ordered bounded tasks with AC/file/dependency/test traceability. This stage reads BOTH existing Architect and Planner definitions. Structural validation checks contracts; the independent reviewer evaluates substance. A task list alone is insufficient design.

Targets are the exact map of currently submitted artifact names to SHA-256 digests. Hash the source file bytes for design/plan input references; even whitespace changes to approved sources invalidate their identity. Submitted snapshots carry increasing versions, original paths, authors and dependency bindings.

Reviewer contexts must differ from ALL task authors and from previous review invocations. Requirements findings route to BA; design/plan findings to Planner; code defects to Developer. Route to the earliest open finding owner. Initial review plus two re-reviews per gate is a lifetime task budget, including later invalidation. A third rejection blocks; a third approval never replenishes budget for subsequent changed artifacts. Restart, upstream routing and repair do not reset it.

A later report must explicitly dispose of applicable outstanding findings. IDs cannot be silently retargeted or downgraded to escape a prior HIGH/CRITICAL blocker. Zero findings is valid when nothing remains outstanding. HIGH/CRITICAL must be resolved; lower issues require resolved/accepted dispositions, and consequential acceptance requires a real owner decision bound to the exact targets. Historical findings remain in the ledger while an upstream artifact is being repaired and must be disposed at the applicable later gate.

## Execution evidence

While Developer or Reviewer owns an active token:

```json
{"edition":"codex","expectedRevision":12,"actor":{"role":"reviewer","context":"ACTUAL_REVIEW_CONTEXT"},"token":"ACTIVE_TOKEN","argv":["node","test/product.test.js"],"timeoutMs":60000}
```

Only the `check` command creates execution receipts. Public `act` cannot inject them. It actually executes argv without a shell in the product root (optional safe relative `cwd`), recording command, location, exit status, output/error path+hash, context and exact before/after code/artifact identity. Missing executables are `unavailable`, failed/time-out/changed-code checks are `fail`; neither counts as pass. Unrun criteria remain unverified, never invent passing evidence.

For final verification, Developer must have a passing receipt on final code, Reviewer must execute independent passing checks on that same code, and every criterion must cite fresh Reviewer receipts with status `pass`. A failed/unavailable check in the current review invocation blocks approval. Inspect traceability: checking structure alone cannot prove product behavior. Review correctness separately from any predictive/statistical quality objective.

## Recovery and acceptance

On restart use `status`, inspect active dispatch/counters/findings and nextRole. Source edits/missing files/code membership or mode changes invalidate affected and dependent approvals, return to earliest author stage and prevent stale evidence releasing the next gate. Editing accepted check output also reopens verification work. History and immutable prior objects remain.

If a token is left by an interrupted worker, confirm the old context stopped and explicitly release it with reason. Start a new native context instead of repeating old writes/reviews. Competing/stale updates reject under the existing ECC lock/CAS primitives. A crashed process can leave an orphan lock: stop all writers, inspect its host/PID, then remove only a confirmed stale `.ecc-state.lock`. Locks are not expired or stolen automatically; unknown/live owners require reconciliation.

Ordinary blockers can be resolved by an explicit owner decision and `unblock`, even when upstream content changed during interruption. Exhausted review loops stay escalated; do not silently reset counters or disguise a retry as a new task. The owner may change scope/close the task and explicitly authorize separately scoped work.

After verified implementation, present the exact approved artifacts, criterion coverage and actual results, findings/dispositions, assumptions/limitations, blockers, review counts and history. The workflow waits at `user_acceptance`; this implementation task also requires Gary's acceptance. A disposable fixture's simulated owner acceptance is test evidence only. Never interpret acceptance as merge/deployment permission.

## Upstream updates and tests

Keep customizations in this fork. Review selected upstream changes before updating frozen project definitions and executor policy. Existing active configurations reject source drift, including a CLI from another checkout. Retain the original checkout to resume old tasks; migrations/upgrades of active policy are deliberately not automatic in v1.

From this fork:

```bash
npm run test:hammer-swe
HAMMER_TEST_EDITION=claude npm run test:hammer-swe
npm run test:validators
npm run lint
npm run build:opencode
```

[Validation evidence](validation.md) separates deterministic fixtures, actual subprocess checks, live Codex-host contexts, standalone CLI initialization, and unavailable Claude/doc access. The full ECC test matrix is broader than this change; do not infer unrun suites passed.
