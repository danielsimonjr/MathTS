---
'@danielsimonjr/mathts-functions': minor
'@danielsimonjr/mathts-parallel': minor
---

Implement parity issue #1649: scalar trees are evaluated column by column. Add the option `autodiff: 'forward' | 'reverse'` of `compileScalarGradient`, `compileScalarVariableGradient`, `evalDiffTreeArray`, `fitScalarParameters` and the search `fit` options, and the options `procs`, `parallelism` and `refits` of the search option `parallel`. `WorkerPool` takes `{ workerType: 'process' }` to start child processes.
