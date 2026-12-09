# Validation and acceptance package

Validated December 9, 2026 in this task's cloud worktree. Implementation remains on `feature/hammer-swe-workflow-v1.2`. No merge, deployment, global settings change or DFS implementation was performed.

## Independent artifact and code review

- [Original predevelopment review](predevelopment-review.json): requirements/reuse approved; design/plan approved after fixing policy drift and executable-mode/submodule identity. Exact source hashes retained.
- After the saved checkpoint, a fresh `/root/checkpoint_review` context first independently re-reviewed the saved design and plan and confirmed unchanged hashes/approval before work resumed.
- [Final independent checkpoint review](evidence/independent-checkpoint-review.json): 34 tests independently passed, targeted ESLint passed, no unresolved HIGH/CRITICAL findings at the recorded source hashes. The symlink-name bypass and retired-criterion finding trap were reproduced as [failing regressions](evidence/checkpoint-regressions-red.txt), fixed and re-reviewed.
- Main session performed all repository writes/integration. Research/review workers were read-only. Model selection was inherited. At most three workers ran concurrently.

## Actual checks

| Check | Actual outcome | Evidence |
| --- | --- | --- |
| Codex-configured deterministic suite, real subprocess evidence | 34 passed, 0 failed/skipped | [Tests and coverage](evidence/codex-fixtures-and-coverage.txt) |
| Claude-configured deterministic suite, no Claude executable used | 34 passed, 0 failed/skipped | [Claude fixtures](evidence/claude-fixtures.txt) |
| Coverage, new CLI plus Hammer modules | 99.21% statements/lines, 94.66% branches, 100% functions; enforced >=80% | [Machine-readable coverage](evidence/coverage-summary.json) |
| Independent reviewer execution | 34 passed, targeted lint passed | [Review record](evidence/independent-checkpoint-review.json) |
| Existing runner integration: Hammer, context-profile store, ECC CLI, install plan, npm publish surface | All 5 files passed; runner aggregate count is reported verbatim, separate Hammer native-runner count above is authoritative for its tests | [Final integration](evidence/integration.txt) |
| Repository validators | Passed; existing host-compatibility warnings remain | [Validator output](evidence/repository-validators.txt) |
| Repository lint | Passed, 0 errors; 219 existing JavaScript warnings | [Lint output](evidence/repository-lint.txt) |
| OpenCode build | Passed | [Build output](evidence/opencode-build.txt) |
| Package surface / actual `npm pack --ignore-scripts` | Passed in integration; prepack execution is covered separately by the build, not claimed by the ignore-scripts test | [Integration](evidence/integration.txt) |
| Full ECC test/coverage matrix, Docker/native Rust/platform/live provider lanes | Not run | Outside the focused change checks; not counted as passing |

Terminal .txt evidence is an ASCII display export (Unicode escaped and trailing whitespace trimmed) to satisfy the repository Unicode policy. [Exact original terminal bytes](evidence/raw-terminal-evidence.json) are preserved as base64 with SHA-256 digests. [Exact native command receipts](evidence/native-codex/receipts.json) similarly preserve their original bytes and result paths; decoded digests match the captured state, with no altered execution outcomes.

Commands ran from `/workspace/HammerSWE-Agents` using Node 24.22.3. Test subprocesses ran inside disposable Git roots. Relevant commands:

```bash
npm run test:hammer-swe
HAMMER_TEST_EDITION=claude npm run test:hammer-swe
npm run test:validators
npm run lint
npm run build:opencode
```

Coverage command and expected-file integration selection are preserved in the test output/report and source. New tests include actual competing CLI processes against one expected revision, exclusive orphan-lock refusal, source/mode/new/deleted-file invalidation, wrong revision and role/token rejection, all three gate limits, ordinary owner unblock, historical finding disposition and actual missing/failed/timed-out commands. No receipt injection through the public API is permitted.

The initial skill-trigger generator refused without its required dedicated auth home; it was not forced or bypassed. The existing manifest identified itself as hand-seeded. Its existing entries/provenance were preserved, the Hammer trigger was manually added, and registry/coverage digests recomputed before validators passed. Catalog edits are generated count changes for 328→329 skills, with 72 agents and 99 legacy command shims unchanged.

## Live Codex-host pilot

[Captured pilot summary](evidence/native-codex/summary.json) and [complete state/history](evidence/native-codex/.hammer/work/LIVE1/state.json) preserve actual locations, exact revisions, native context identities, findings, counters and command receipts. This is a captured evidence archive, not a configured project relocated into docs; its original `/tmp` repository/source paths are intentional.

1. A native `/root/pilot_author` context read the installed entrypoint and pinned BA definition and returned concrete requirements.
2. A separate `/root/pilot_requirements_review` verified exact requirements source/object identity and approved.
3. The author read BOTH existing Architect and Planner definitions and returned solution design and bounded plan.
4. A separate `/root/pilot_design_review` verified exact design/plan identities and approved.
5. The author returned Node tests and the smallest implementation. Main persisted all writes; an explicitly labeled identity-function defect was retained for fault injection, and an actual developer check failed.
6. After checkpoint source fixes, the original pilot/policy was preserved. A fresh disposable project installed the corrected executor. Unchanged requirements/design/plan bytes and their actual native reviews were intentionally reused after exact-hash verification, rather than silently updating an active task's policy or repeating unaffected work blindly.
7. A fresh `/root/pilot_fault_review` independently executed tests: 6 ran, 0 passed, 6 failed. It returned HIGH `LIVE-F1`, and the validator routed to implementation at verification attempt 1.
8. Main applied the author's smallest repair, obtained a fresh passing developer receipt, and submitted code version 2.
9. A fresh `/root/pilot_repair_review` independently executed all 6 tests successfully and inspected the arithmetic rule/interface/no side effects. It explicitly resolved `LIVE-F1`; the exact-code AC1 coverage cites its actual receipt. The validator released `user_acceptance` at verification attempt 2.

Final pilot state: requirements/design/plan approved, repaired code verified, no active worker, HIGH finding resolved, `acceptance: null`. A real owner decision was not supplied. Simulated owner acceptance and rejection paths are tested in the deterministic fixtures; they are not represented as Gary accepting this implementation.

## Runtime capability matrix

| Capability | Codex | Claude Code |
| --- | --- | --- |
| Separate project-local native entrypoint generated | Tested `.agents/skills/hammer-swe/SKILL.md` | Tested `.claude/skills/hammer-swe/SKILL.md` |
| Edition locked / other runtime unnecessary | Deterministic fixtures passed | Deterministic fixtures passed |
| Contract/gate/rejection/invalidation/recovery parity | 34 focused tests passed | Same 34 focused tests passed |
| Actual native author/reviewer contexts | Live Codex-host pilot above | Unavailable: `claude` not installed |
| Standalone runtime execution | `codex-cli 0.172.0-alpha.2` installed; [exec failed before model initialization](evidence/codex-standalone-unavailable.txt) because host home is read-only | Not run; executable absent |
| Automatic native `/hammer-swe` discovery in a fresh interactive session | Not independently proven; host pilot explicitly read installed native entrypoint | Unverified |
| Current official runtime documentation | Direct HTTPS denied by proxy CONNECT 403 | Direct HTTPS denied by proxy CONNECT 403 |
| End-to-end live AC1–AC9 proof including actual owner acceptance | Not claimed; pilot waits at user acceptance | Unverified |

Official URLs attempted: `https://developers.openai.com/codex/multi-agent`, `https://developers.openai.com/codex/skills`, `https://code.claude.com/docs/en/sub-agents`, `https://code.claude.com/docs/en/skills`. Read-only requests returned tunnel 403. Official raw GitHub Codex config/skills pages were accessible but redirected readers to these same documentation destinations; this is not a substitute for full current feature verification. Installed Codex CLI help confirmed command syntax only. No sandbox, TLS/signature checks, auth settings or global home configuration were weakened to force a run.

To finish native runtime certification, use the selected edition in a permitted host, verify automatic skill discovery and actual fresh native worker contexts, then run a complete isolated acceptance pilot. Claude requires an installed/authenticated Claude Code runtime; Codex standalone requires its normal writable runtime home under host policy. Do not copy credentials or edit active policy hashes to force a pass. Required official-doc network additions are `developers.openai.com` and `code.claude.com`; current environment settings were preserved.

## Acceptance traceability and limitations

| PRD | Evidence |
| --- | --- |
| AC1 | Two isolated setup paths, conflict/settings preservation, immutable edition, no cross-runtime execution |
| AC2 | Requirements JSON validation, concrete finding routing to BA, planning prereq rejection |
| AC3 | Design+plan required, exact dependency digests, native independent plan review |
| AC4 | Actual six-test seeded failure → Developer repair → fresh independent six-test pass |
| AC5 | Initial plus two re-review bound at each gate, including invalidation after third approval; counters survive restart |
| AC6 | Source/object/code membership/modes/evidence invalidation and blocked stale acceptance |
| AC7 | Persisted recovery, token release, stale revision rejection, actual competing processes and orphan-lock refusal |
| AC8 | Fresh-context checks, self-review/wrong targets/receipt injection rejection, honest unavailable/fail outcomes |
| AC9 | Exact package reaches user acceptance; user-only acceptance/rejection tested; Gary's acceptance remains pending |
| AC10 | Deterministic parity and live Codex-host evidence separated; standalone/Claude/discovery/docs limits disclosed |
| AC11 | Reviewed exact-path reuse map; existing Architect/Planner unchanged; zero new specialist agent definitions; useful ECC functionality/license retained |

This is a cooperative local validator, not an authentication boundary against an owner editing files or inventing context IDs. Native orchestration establishes separate contexts; the validator enforces recorded independence, version/gate rules and actual command receipts. Structural contracts cannot judge design quality; independent review supplies that judgment. Hosts enforce permissions. Files/submodules outside the supported regular-file contract are not silently omitted. Large raw datasets, predictive model quality and production DFS behavior are outside this delivery.

Slack notifications were requested for [#dev-work](https://hammerworks-mgv9924.slack.com/archives/C0CQDJF2BUZ). The plugin connection was requested, but Slack tools never became callable in this session. No Slack alerts or commit notifications are claimed delivered. [Notification text](slack-notifications.md) records the intended delivery for when the connection is available.
