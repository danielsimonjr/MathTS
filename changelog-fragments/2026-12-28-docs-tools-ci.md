### Changed

- Documentation and tooling pull requests now check formatting on changed files and run the tests that read them. Prose and standalone checks can skip the workspace build. CI avoids scheduling unused coverage, benchmark and Node 24 workers while preserving the required checks.
