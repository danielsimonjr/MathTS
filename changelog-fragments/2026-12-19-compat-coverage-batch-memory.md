### Fixed

- Bound peak memory during `compat` `--coverage` runs by splitting into smaller batches (`DEFAULT_COVERAGE_BATCHES = 12`) with bounded concurrency (`DEFAULT_COVERAGE_CONCURRENCY = 2`, configurable via `COMPAT_TEST_CONCURRENCY`) so CI coverage runners do not OOM with exit 143.
