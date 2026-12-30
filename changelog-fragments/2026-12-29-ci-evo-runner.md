### Changed

- Linux test and coverage jobs use `CI_RUNNER` when configured. External pull requests use GitHub-hosted runners. Browser tests load one page at a time. Release and publish workflows are unchanged.
- Wall-clock benchmarks use a dedicated GitHub-hosted runner to avoid contention with other jobs.
- The workbook job uses a GitHub-hosted runner. Workbench test files run in sequence to keep worker startup from affecting timed tests.
- Compile & Lint requires the development build and repository checks. The registry, site, production and consumer checks reuse the development build in separate jobs.
- CI limits concurrent package tasks and coverage workers. Four functions coverage shards build only their dependencies.
- The full unit oracle builds the internal typed-function export before testing the core package on Bun and Node.
- Self-hosted Node jobs limit Vitest to two workers per job. Two jobs per Node version share the full functions suite. Each selected test runs once.
- The Node 22 scheduling test verifies shard worker counts for the host CPU count and a four-CPU budget.
- The EVO runs one matrix job per Node version at a time. Each compat shard builds only its dependencies. Four large packages run separately from the other packages.
- Site tests wait for Git maintenance before cleanup. The coefficient benchmark measures equal batches to reduce timing noise.
- The unit constructor isolation test uses file URLs for fresh Node processes on Windows.
