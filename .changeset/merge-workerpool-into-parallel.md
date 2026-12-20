---
'@danielsimonjr/mathts-parallel': minor
---

Merge `@danielsimonjr/mathts-workerpool` into `@danielsimonjr/mathts-parallel`. The low-level worker pool now lives in `parallel/src/workerpool/`, and `@danielsimonjr/mathts-parallel` exports every public name of the former package (its `ParallelResult` as `WorkerParallelResult`) plus its `./worker` subpath and `browser` export conditions. The `@danielsimonjr/mathts-workerpool` package is removed from the workspace.
