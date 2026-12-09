# New-project install script validation

`install-hammer-swe.js` replaces the manual CLI-path/version argument sequence with a single command, while delegating installation and conflict protection to the existing setup implementation. Existing lifecycle/executor sources and active project policy hashes are unchanged.

Validated December 9, 2026:

- Installer tests: 7 passed, 0 failed/skipped. Includes both edition configurations, paths with spaces, repeatability, settings preservation, missing/failed/blank/timed-out version detection, explicit Git initialization, nested repository protection and edition conflicts.
- Combined existing workflow and installer suites: 41 passed, 0 failed/skipped.
- New script coverage: 100% statements/lines/functions, 89.79% branches; enforced minimum 80%.
- Targeted ESLint, documentation Markdown lint and npm publish-surface/actual pack checks passed.
- Independent read-only `/root/installer_review` approved and independently ran all 7 installer tests plus lint/diff checks. No actionable findings.
- Actual Codex CLI version detection and installation were exercised twice in a new disposable project using `--init-git`. Detected `codex-cli 0.172.0-alpha.2`, created its native entrypoint and preserved identical configuration on repeat.
- Claude version results are simulated by the installer tests; no claim of live Claude runtime validation. Native Windows command wrappers remain unverified.

Reproduce the focused checks from the Hammer checkout:

```bash
node --test tests/scripts/install-hammer-swe.test.js tests/lib/hammer-swe.test.js
node install-hammer-swe.js --help
```

The wrapper never installs third-party tools, modifies global settings or launches a model session. Git initialization requires an explicit `--init-git` flag. See [setup instructions](README.md).
