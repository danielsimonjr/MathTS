### Changed

- Every CI job uses a GitHub-hosted runner, and a workflow test fails on any other runner label.
- Compile & Lint requires the development build and repository checks. The registry, site, production and consumer checks reuse the development build in separate parallel jobs.
- Full Node runs split functions and compat into four single-shard lanes each. Four large packages run separately from the other packages. Each compat and functions shard builds only its dependencies. Each selected test runs once.
- Four functions coverage shards build only their dependencies. Coverage jobs use at most two Vitest workers in each package.
- Packed-consumer checks reuse a single set of packed workspace tarballs via `MATHTS_CONSUMER_TARBALLS_DIR` and batch esbuild bundling and fence transpilation per pass instead of repacking 32 packages three times.
- The published package comparison always revalidates registry metadata, so a stale npm cache cannot hide a new release.
- A test compares the Chromium package list of the browser smoke job with the installed Playwright. The job loads one test page at a time.
- `RUN_VITEST_NODE_CPUS` limits the Node test runner to part of the available CPUs. The scheduling test verifies shard worker counts for the host CPU count and a four-CPU budget.
- The full unit oracle builds the internal typed-function export before testing the core package on Bun and Node.
- Workbench test files run in sequence to keep worker startup from affecting timed tests.
- Site tests wait for Git maintenance before cleanup. The coefficient benchmark measures equal batches to reduce timing noise.
- The unit constructor isolation test uses file URLs for fresh Node processes on Windows.
- The Vitest browser devDependency `ws` is pinned to 8.23.4. Versions before 8.23.2 fail the high audit (GHSA-rx28-c24h-x234, GHSA-w7p6-25gg-jppr). 8.23.4 also includes the later frame-inflation fix.
