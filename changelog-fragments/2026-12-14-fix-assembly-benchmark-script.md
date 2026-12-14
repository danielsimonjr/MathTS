### Fixed

- **The `benchmark` script of `assembly` runs the WASM benchmark suite (#2757):** it named `assembly/benchmarks/run.js`, a file that no commit ever held, so `bun run benchmark` failed with `Cannot find module`. It now starts `tools/benchmark/wasm/run-node.mjs`, the WASM-vs-JS suite.
