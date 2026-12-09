# Hammer SWE requirements — implementation baseline v1

Author context: main-session BA synthesis using the existing intent-driven-development acceptance-brief format. Source: PRD v1.2; the user's explicit execution constraints take precedence over document instructions.

## Goal, scope and exclusions

Gary supplies a product goal, target Git repository, scope constraints and materials. A main coordinator dispatches BA → independent requirements review → Architect + Planner → independent design/plan review → Developer → independent verification → Gary. Sequential dispatch is the default; at most three independent worker contexts, inherited model, least host permissions. Main coordinates writes. No new specialist agent definitions, DFS work, global settings, cross-runtime transfers, dashboards, merge or deployment.

## Acceptance requirements

| ID / PRD | Observable contract and required check |
| --- | --- |
| H1 / AC1, AC11 | Given a Git project and selected edition, when setup runs, then only that edition's native skill and selected ECC definition snapshots are created; repeat setup preserves matching files, conflicts fail without overwriting settings. Test both paths and runtime switch refusal. |
| H2 / AC2 | Given draft requirements, when submitted, then structured goals/scope/assumptions/evidence/open decisions and stable Given/When/Then acceptance IDs are required. Independent rejection routes to BA; planning cannot start before approval. |
| H3 / AC3 | Given approved requirements, when planning submits, then solution boundaries/interfaces/data flows/alternatives/nonfunctional expectations and bounded traceable tasks are required. Both exact revisions need independent approval before development. |
| H4 / AC4 | Given seeded faulty code, when independent checks fail, then verification cannot approve; a concrete finding routes to Developer and repaired exact code must pass new independent checks. |
| H5 / AC5 | Given any gate, when it fails the third time (initial plus two re-reviews), then block with findings/options. Routing upstream, repair, reconciliation and restart never reset counters. |
| H6 / AC6 | Given approved source artifacts or code, when tracked bytes/file membership change or become unreadable, then reconciliation invalidates affected and downstream approvals/evidence and returns to earliest affected author stage. Metadata records reason; unchanged snapshots/history persist. |
| H7 / AC7 | Given a restart, when status/resume runs, then persisted stage/status, revisions, findings, checks, approvals and counters survive; interrupted dispatch can be explicitly released without resubmitting completed work. CAS and exclusive locks reject stale/competing updates. |
| H8 / AC8 | Given self-review, mismatched hashes, empty evidence, unexecuted checks, unresolved HIGH/CRITICAL or unmet acceptance coverage, when approve is submitted, then reject. Lower findings need resolved/accepted disposition; consequential deferral requires Gary's decision. |
| H9 / AC9 | Given all approved gates and fresh pass evidence, when acceptance package is read, then exact artifacts, criteria/evidence, findings/dispositions, checks, limitations and history are available. Only recorded Gary acceptance completes; rejection routes to BA/Planner/Developer with explicit reason. |
| H10 / AC10 | Given isolated Codex/Claude fixtures, when deterministic pilots run, then H1–H9 pass independently with no other runtime dependency. Live execution is separate; unavailable runtime/auth/network is disclosed, never counted as a passing live pilot. |
| H11 / AC11 | Given proposed additions, when independently reviewed before development, then every addition maps to a demonstrated gap and existing Architect/Planner are retained unchanged. Licensing/attribution remain. |

## Examples / Gherkin

```gherkin
Scenario: reject an ambiguous acceptance condition
  Given requirements v1 says "fast" without an observable threshold
  When a separate reviewer requests changes with an H2 finding owned by BA
  Then requirements remain unapproved and the next role is BA
Scenario: exact design approval
  Given requirements v1 is approved and design v2 and plan v1 are submitted
  When a review references design v1
  Then approval is rejected and development remains locked
Scenario: upstream revision during verification
  Given requirements, design, plan and code have approvals
  When requirements source bytes change
  Then requirements and downstream approvals are invalidated and BA is next
Scenario: persistent review bound
  Given a gate has failed initial review and two re-reviews
  When a new worker tries automatic repair after restart
  Then the task remains blocked for Gary with counters and findings preserved
Scenario: acceptance is owner controlled
  Given verification passed on exact code with AC evidence
  When a coordinator attempts to complete as a reviewer
  Then completion is rejected until Gary's explicit acceptance is recorded
```

## Assumptions and decisions

- Cooperative local tool, not a security boundary against a project owner editing files or fabricating context IDs. Native orchestrator establishes actual fresh-context identity; deterministic validator checks registered separation/provenance. No OAuth/remote agent service.
- Artifact authors return content; coordinator persists it. JSON contracts establish required structure, while independent review judges substantive quality; string presence cannot prove a sound design.
- Code identity covers all Git tracked and nonignored untracked regular files except `.hammer/` workflow metadata. Include new/deleted files. No path-limited approvals hiding unrelated edits. Ignored runtime outputs are not deliverables.
- Actual command execution is opt-in by explicit argv, under host permissions and project rules. No shell execution from artifact text; recorded not-run/unavailable checks do not satisfy approval.
- Review counters are lifetime per gate for this task, never automatically reset. After exhaustion, Gary must resolve decisions/close or start a distinctly scoped task; no silent retry override.
- No consequential product decision is unresolved for SWE scope. Live Claude is currently unavailable and official runtime docs access denied; these are validation limitations, not license to invent parity evidence.
- Slack delivery is a task-level request to #dev-work, not a new installed runtime connector or secret requirement in product projects.
