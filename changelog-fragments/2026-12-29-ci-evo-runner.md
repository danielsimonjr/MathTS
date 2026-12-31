### Changed

- Linux test and coverage jobs use `CI_RUNNER` when configured. External pull requests use GitHub-hosted runners. Browser tests load one page at a time. Site deployment, packaging, release and publish workflows stay on GitHub-hosted runners.
- Wall-clock benchmarks use a dedicated GitHub-hosted runner to avoid contention with other jobs.
- The workbook job uses a GitHub-hosted runner. Workbench test files run in sequence to keep worker startup from affecting timed tests.
- Compile & Lint requires the development build and repository checks. The registry, site, production and consumer checks reuse the development build in separate jobs.
- Packed-consumer checks reuse a single set of packed workspace tarballs via `MATHTS_CONSUMER_TARBALLS_DIR` and batch esbuild bundling and fence transpilation per pass instead of repacking 32 packages three times.
- The published package comparison always revalidates registry metadata, so a stale npm cache on a persistent runner cannot hide a new release.
- The browser smoke job installs its Chromium packages on Ubuntu 22.04 as well as 24.04 and 26.04. A test compares each package list with the installed Playwright.
- CI limits concurrent package tasks and coverage workers. Four functions coverage shards build only their dependencies.
- The full unit oracle builds the internal typed-function export before testing the core package on Bun and Node.
- Self-hosted Node jobs limit Vitest to two workers per job. Full Node runs split functions into four single-shard lanes matching compat. Each selected test runs once.
- The Node 22 scheduling test verifies shard worker counts for the host CPU count and a four-CPU budget.
- The EVO runs one matrix job per Node version at a time. Each compat and functions shard builds only its dependencies. Four large packages run separately from the other packages.
- Site tests wait for Git maintenance before cleanup. The coefficient benchmark measures equal batches to reduce timing noise.
- The unit constructor isolation test uses file URLs for fresh Node processes on Windows.
- The Vitest browser devDependency `ws` is pinned to 8.23.4. Versions before 8.23.2 fail the high audit (GHSA-rx28-c24h-x234, GHSA-w7p6-25gg-jppr). 8.23.4 also includes the later frame-inflation fix.
