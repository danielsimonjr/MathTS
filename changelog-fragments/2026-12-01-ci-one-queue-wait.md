### Changed

- **CI: each job waits for a runner once.** The `Detect changes` job is gone. Each job
  classifies the changed paths in its second step (`.github/actions/detect-changes`), so
  a job no longer waits for a first runner, then for a second one. In run 46703109157
  the first wait was 6.9 min. A documentation-only pull request now starts the Benchmark,
  Coverage and Browser jobs, and each one ends after the classification step.
- **CI: a pull request runs the vitest suite on Node 22 only.** The Node 24 leg of a pull
  request builds and runs the dist smoke test. A push to `main`, the nightly run and a
  manual run execute the suite on Node 22 and Node 24.
- **CI: a run on `main` is not cancelled by the next push.** It is the run that executes
  the suite on Node 24. GitHub keeps one pending run, so the runs execute one at a time.
- **CI: a pull request that bases on a `codex/` branch gets a CI run.** Its checks attach
  to the head commit and stay valid when the base changes to `main`.
