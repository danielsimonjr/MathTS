### Added

- **Derivative modes and worker options of symbolic regression (#1649, 7 rows):** `autodiff: 'reverse'` computes all partial derivatives of a tree in one backward sweep. `parallel` takes `procs`, `parallelism: 'multithreading' | 'multiprocessing'` and `refits: true`, which runs the constant refits on the workers. The result is the one of the serial run. `WorkerPool` can start child processes (`{ workerType: 'process' }`).
- **Faster evaluation of scalar trees (#1649):** a tree is evaluated column by column. For 1,000 rows, evaluation takes 0.06 to 0.27 and a gradient 0.09 to 0.19 of the previous time, and a seeded search with refits 0.46 to 0.54 (interleaved, two runs each on Node and Bun; `docs/BENCHMARK_RESULTS.md`). No speedup is claimed for the worker options.
