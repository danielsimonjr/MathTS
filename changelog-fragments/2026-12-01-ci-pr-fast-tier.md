### Changed

- **CI: a pull request runs the tests that its changes affect.** Test (22.x) runs
  `run-vitest-node.mjs --changed <base>`, Test (24.x) builds and runs the dist smoke
  test, and Coverage ends after the `Detect changes` step. The full suite and the
  Coverage run execute on a push to `main`, on the nightly run, on a manual run, on the
  release pull request, and on a pull request that changes a build, test or CI file
  (`full-suite-paths` of `.github/actions/detect-changes`). The fast tier does not select
  a test that reads another package through its built `dist`, so a `functions` change does
  not run the `compat` suite before the merge.
