### Changed

- Linux test and coverage jobs use `CI_RUNNER` when configured. External pull requests use GitHub-hosted runners. Browser tests load one page at a time. Release and publish workflows are unchanged.
- Compile & Lint requires both the build and packaging checks and the separate formatting and repository checks.
- CI limits concurrent package tasks and coverage workers. Four functions coverage shards build only their dependencies.
- The full unit oracle builds the internal typed-function export before testing the core package on Bun and Node.
- Self-hosted Node jobs limit Vitest to two workers per job. Each job still runs every selected test.
- The unit constructor isolation test uses file URLs for fresh Node processes on Windows.
