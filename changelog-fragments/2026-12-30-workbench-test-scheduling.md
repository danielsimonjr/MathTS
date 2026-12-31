### Fixed

- Check the Node 22 shard worker counts against both the host CPU count and a four-CPU budget (#3197).
- Run Workbench test files one at a time to prevent render workers from competing with the 3D benchmark on shared runners (#3197).
- Run package coverage on a dedicated runner to avoid contention during geometry tests (#3197).
- Run wall-clock benchmarks on an isolated runner to keep other jobs from affecting the control measurements (#3197).
- Isolate the Node 22 and 24 jobs that run the full suite of timing and export tests (#3197).
- Share a single development build artifact across CI jobs, split `Compile & Lint` checks and Node/coverage shards, cap self-hosted Turbo and Vitest concurrency, and keep heavy formatting, consumer packaging, and compat coverage shards on `ubuntu-latest` so every CI job completes well within its timeout (#3197).
- Pin the Vitest browser devDependency `ws` to 8.23.4. Versions before 8.23.2 fail the high audit (GHSA-rx28-c24h-x234, GHSA-w7p6-25gg-jppr). 8.23.4 also includes the later frame-inflation fix.
