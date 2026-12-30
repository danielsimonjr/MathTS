### Fixed

- Run Workbench test files one at a time to prevent render workers from competing with the 3D benchmark on shared runners (#3197).
- Run package coverage on a dedicated runner to avoid contention during geometry tests (#3197).
- Run wall-clock benchmarks on an isolated runner to keep other jobs from affecting the control measurements (#3197).
- Isolate the Node 22 and 24 jobs that run the full suite of timing and export tests (#3197).
