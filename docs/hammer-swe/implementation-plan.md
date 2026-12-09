# Hammer SWE implementation plan v1

Prepared with the existing `agents/planner.md` task/dependency/test conventions, following design.md and requirements H1–H11.

1. **Review baseline before code** (H11): independent agent reviews PRD, reuse-map, requirements, design and this plan. Fix blocking findings and retain exact reviewed hashes/reports.
2. **Write failing transition and integration tests** (H2–H9): requirements/plan gate prerequisites, structured content, self-review/wrong hashes, failure routing, third failure, invalidation, evidence integrity, acceptance, restart/CAS/locks. Verify RED before implementation.
3. **Implement narrow reducer and artifact contracts** (H2–H9): `scripts/lib/hammer-swe/{contracts,lifecycle}.js`, no external dependencies. Tables drive legal stages and ownership, counters are persistent. Split cohesive modules, no replacement framework.
4. **Implement store and execution evidence** (H6–H9): `{store,artifacts,evidence}.js` using existing lock/safe I/O/digests. Test real subprocesses, competing versions, edited evidence, crash-safe interrupted dispatch recovery. Do not execute artifact-supplied shell.
5. **Install one native entrypoint per project** (H1,H10,H11): `skills/hammer-swe/SKILL.md`, shared templates and small installer, `scripts/hammer-swe.js` CLI. Pin/verify complete executor and transitive helper hashes on every command, test drift blocking, include executable modes and reject submodules. Generate discovery files from canonical shared definitions; project-local pin and conflict detection. Preserve upstream/global settings. Native fresh review contexts, inherited models, no cross-runtime calls.
6. **Exercise isolated editions** (H1–H10): sample driver validates complete pipelines with seeded rejection/repair, upper-level routing, exhausted reviews, acceptance and restart. Actual Codex context validation where available, Claude unavailable explicitly reported. Do not call a simulated check a live-runtime proof.
7. **Independent review/testing and delivery** (H8,H9,H11): independent reviewer inspects code diff, security boundaries, tests and actual evidence; address defects and rerun affected checks. Relevant repository validators/lint/build/catalog packaging checks; document gaps. Deliver setup, usage, evidence, limitations and reviewable feature-branch commits; wait for Gary's acceptance, do not merge/deploy.

## Risks / controls

- Recreating covered ECC roles: reuse-map reviewed first; no new specialist agent files.
- Model/permission inheritance: copy only definition bodies and append Hammer contract; drop runtime-specific frontmatter model directives; no global config writes.
- Approval theater: exact bytes + separately dispatched reviewer + check receipts, explicit local trust limits.
- Hidden changed files: full Git tracked/nonignored manifest, no selected-file loophole.
- Replay/races: expected revision, dispatch token, exclusive existing lock, evidence pre/post identity.
- Scope creep: no DFS, UI, hosted service, cross-tool transfer or broad ECC installation.

## Validation exit

Required: meaningful automated AC1–AC9/AC11 fixtures for each edition, new-module coverage >=80%, independent predevelopment and code reviews, relevant repository checks, honest runtime capability matrix. Live AC10 remains unverified where native runtime/auth/network is unavailable. M4 requires Gary, never simulated acceptance of this implementation task.
