# Hammer SWE engineering routines

Two optional, scope-driven routines for either independent Hammer SWE edition. They supplement the normal requirements, plan, implementation and independent verification gates; they do not install a service, change agent configuration, authorize expenditure, or replace the release process. Keep the existing pinned executor unchanged.

## Invoke and scope

Use the reviewed copy of this document in the Hammer framework checkout, or give its exact revision and contents to the selected native session as task material. In a configured project, locate the framework source through `.hammer/config.json` (`sourceRoot`); the document is `docs/hammer-swe/engineering-routines.md` there. Do not update a pinned executor or edit policy hashes to obtain the document. If that checkout predates this guide, supply this document separately from a reviewed revision.

- **Codex:** in the product project, select `$hammer-swe` (or the installed Hammer SWE skill through the picker).
- **Claude Code:** in the separately configured product project, invoke `/hammer-swe`.
- With either entry, include the relevant routine name and approved scope in the prompt; this document is guidance referenced by task materials, not a new slash command, auto-trigger, or replacement maintenance skill.
- For an ordinary ECC project without Hammer configuration, read this guide explicitly and apply the appropriate routine with the project's existing review process.

Example request:

> Use Hammer SWE and Engineering Routines: Performance Optimization. Investigate the local import preview on a frozen synthetic dataset. Establish p90 latency and propose a measurable target before changing behavior. Preserve the import results, validation rules, and test coverage. Open a PR with before/after evidence and a rollback plan; do not merge or deploy.

Example request for the second routine:

> Use Hammer SWE and Engineering Routines: Explanatory Artifact. For the approved import architecture change, create a visual explainer with a takeaway headline, a labeled data-flow diagram, and source anchors, decisions, and verification limitations. Do not add a new runtime dependency.

Select only the routine that helps the current task. A small typo, copy change, or localized bug with obvious behavior normally needs existing tests and a clear PR summary, not a benchmark campaign or new explanatory file. If both routines apply, put the measurements in the same acceptance package rather than creating duplicate reports. Use existing `skills/benchmark-optimization-loop/SKILL.md` and `skills/code-tour/SKILL.md` where available; neither is a prerequisite for this guide.

## 1. Performance Optimization

**Trigger:** a latency, throughput, build/CI time, bundle size, resource usage or comparable measurable performance goal. No speculative refactors or unapproved algorithm changes.

### Before editing (requirements and plan)

1. Identify the exact operation and entry point, and which user-visible result must remain unchanged. Record the baseline revision, platform/runtime, hardware or CI runner class, dependency/lockfile version, build configuration, data fixture identity/hash, seed where relevant, and exact executable benchmark and correctness commands. Use disposable and sanitized inputs; never load production write paths or paid services merely to benchmark.
2. Define the primary metric, units, direction, sample count and scenario. For durations (including UI and CI), report **p90** using nearest rank: sort N sampled durations ascending and select item ceil(0.90 × N), one-based. Report N, raw values or a bounded trace, median and p90; do not infer a reliable tail estimate from a tiny sample. Distinguish cold starts from warm runs, cache states, CI queue vs execution time, failed attempts and retries. For bundles, specify entry/route, production build, raw and compressed byte definitions; compare like for like. For other resource metrics, identify an exact unit and calculation. Report errors/timeouts separately and never let omitted failures improve the result.
3. Freeze inputs, evaluator, scenarios, test scope and hard constraints. Gather a representative baseline before setting a material target. Agree an exact threshold (e.g. p90 at or below a stated number of milliseconds), allowable tradeoffs and time/variant budget with the owner, or label an unapproved target as a baseline hypothesis; only diagnose/profile under that hypothesis until scope and material tradeoffs are approved. Never silently change the bar, fixture, coverage, timeouts, or denominator mid-run.
4. Profile the actual slow path first. Use timing spans, flamegraphs, bundle reports or CI step timing a project already supports; distinguish bottleneck evidence from an untested guess. Plan the smallest one-hypothesis change. Avoid global caches, concurrency, or disabled checks that compromise correctness, security, determinism, or data isolation.

### Execute with bounded feedback

- Test the baseline and one candidate variant at a time using the same fixtures, command, measurement method and comparable environment, repeating with sufficient samples to assess noise. If an environment changes materially, rerun the baseline there before comparing. Keep independent expected outputs and all required checks as separate hard gates.
- Record variant, hypothesis, revision, command, sample count, metrics, error rates, correctness/coverage outcomes, result versus target and disposition. Do not tune to an acceptance fixture and then call it independent generalization.
- Stop when the agreed target is met, there is no improvement beyond measured noise, an unresolved regression appears, required evidence is missing or the budget is reached. At most three review/repair rounds for this routine (initial review plus two re-reviews); use fresh review context, re-review the changed diff and relevant regressions, and close/disposition existing open findings. The stricter existing per-gate Hammer limits still apply; no counter reset across restarts or retries. A rejected/blocked change does not become the default.
- Repeat baseline and candidate in the same scenario at the final revision, and independently replay affected entry points and unchanged behavior. A secondary improvement does not override a failed primary target or guardrail. Label measured, not verified and proxy-only outcomes separately.

### Acceptance record

Include in the existing PR and evidence package: frozen revision/fixture/environment and exact commands; metric definition, baseline, target or hypothesis, final result and delta; sample count, noise and errors; actual regression/coverage outcomes and missing checks; profile finding; independent reviewer evidence; migration or rollback steps. Mark target pass/fail/not verified. Explain whether the result was local, CI or deployed and never imply a local win is a production measurement. Changes to model behavior, risk limits, validation rules, public semantics or coverage require separate explicit approval, not a maintenance/performance label. Merge and deployment remain separate approvals.

## 2. Explanatory Artifact

**Trigger:** a substantial feature, architecture, cross-component integration, consequential model/algorithm change or complicated root-cause fix where the owner/reviewer needs to understand how it works. Scope it to the affected paths, not the whole system.

Plan one **visual-first artifact** alongside the task's existing evidence. For complex explanations, default to a self-contained HTML visual explainer or equivalent project-native visual artifact. A simple concept can use one clear, lightweight diagram. Markdown or code-tour links provide supporting detail, not a substitute for the visual explanation.

### Visual design

- Lead with a prominent takeaway headline and one or two sentences of context. Make the central visual the focus: a labeled process/architecture flow for a system or a chart appropriate to the available evidence for measurements.
- For measurable research, show baseline versus candidate or distributions and relevant summary values where the evidence supports them. Label units, cases, periods, axes, legends and sample counts; distinguish measured observations from illustrative or unavailable data. Do not manufacture observations or use decorative charts.
- Use a clear visual hierarchy, legible type, spacing and accessible contrast. Do not rely on color alone. Include meaningful labels or text alternatives for visuals and make layouts responsive on mobile.
- Offer hover or tap details, or expandable sections, only where inspection adds understanding (such as observation details, metric definitions or linked evidence). Ensure the same information is reachable with keyboard and touch; avoid essential hover-only content and gratuitous animations.
- Keep supporting explanation concise, with verified source anchors and relevant evidence links. Keep HTML local/self-contained, accessible and free of external calls, credentials, tracking or new application dependencies. Video is optional only when explicitly requested. Do not modify production UI to deliver an explanation.

The artifact should answer:

- **What changed / why:** user-visible purpose, before vs after, boundaries and non-goals.
- **How it works:** entry point, main modules and interfaces, data flow, decisions/branch points, key invariants and failure handling. Ground each important node or assertion in actual relative file and symbol/line anchors at a named revision. Distinguish observed behavior from intended design and illustrative/synthetic inputs.
- **Why this approach:** principal tradeoffs, rejected alternatives, consequences and known constraints.
- **What was verified:** same-revision tests, commands and evidence locations, key outcomes with pass/fail/not verified, assumptions and gaps; separate determinism/correctness from predictive or business outcomes.
- **How to operate and undo it:** relevant usage, migration/rollback and monitoring where applicable.

Save in the product repository's established documentation/PR artifact location, or provide a reviewed standalone artifact if it must not be public. Record artifact version and the code revision it describes (refresh source anchors after code changes). No raw production data, private customer examples, credentials or sensitive logs in the artifact, including hidden HTML/metadata. Use sanitized synthetic examples and verify privacy before sharing. Keep the artefact human-readable and short; reuse evidence links rather than copying full logs.

### Independent verification and validation (IV&V) checklist

Before including a complex change in the acceptance package, an independent reviewer should:

- [ ] Trace the real entry point and each diagram flow or cited code anchor at the stated revision; identify missing branches, invalid assumptions, or mismatched names.
- [ ] Check the artifact describes implemented behavior and decisions accurately, not merely the plan; distinguish hypothetical examples from measured results.
- [ ] Verify linked evidence and the affected entry-point regression tests; cite concrete command results or mark not verified. Open/render the artifact on desktop and mobile; check visual hierarchy, contrast, labels, data/units, source anchors and equivalent keyboard/touch interaction where present.
- [ ] Check the stated limitations, rollback route and sanitized data; flag stale anchors, broken links, external calls and hidden sensitive content.
- [ ] Record findings and dispositions in the existing review ledger. The author is not their own independent reviewer; if fresh reviewer context or rendering is unavailable, say so and keep that criterion unverified.

The artifact helps an owner inspect and accept work; it is not proof of correctness and cannot replace independent review, actual executed tests, owner approval, or release checks. This routine has no schedule, tool permission, automated publication, or paid execution implied.
