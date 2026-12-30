### Changed

- Linux test and coverage jobs use `CI_RUNNER` when configured. External pull requests use GitHub-hosted runners. Browser tests load one page at a time. Release and publish workflows are unchanged.
- Compile & Lint requires both the build and packaging checks and the separate formatting and repository checks.
- CI limits concurrent package tasks and coverage workers. Four functions coverage shards build only their dependencies.
- The full unit oracle builds the internal typed-function export before testing the core package on Bun and Node.
- Self-hosted Node jobs limit Vitest to two workers per job. Two jobs per Node version share the full functions suite. Each selected test runs once.
- The EVO runs one matrix job per Node version at a time. Each compat shard builds only its dependencies. Four large packages run separately from the other packages.
- Site tests wait for Git maintenance before cleanup. The coefficient benchmark measures equal batches to reduce timing noise.
- The unit constructor isolation test uses file URLs for fresh Node processes on Windows.
