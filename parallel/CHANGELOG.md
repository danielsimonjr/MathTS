# @danielsimonjr/mathts-parallel

## 0.15.1

### Patch Changes

- db33d88: Speed up workbook previews and saves, expression evaluation, numeric kernels and WebAssembly operations. Preserve saved edits, dependency values and numeric behavior when reusing cached results.
- Updated dependencies [db33d88]
  - @danielsimonjr/mathts-core@0.33.4

## 0.15.0

### Minor Changes

- cf88ea3: **Breaking change.** Import pools and helpers from `@danielsimonjr/mathts-parallel`. The pool loads its bundled worker automatically. Remove imports of `@danielsimonjr/mathts-parallel/worker` (including Vite's `/worker?url`) and omit `workerScript` or call `await resolveDefaultWorkerScript()` from the root package.

## 0.14.2

### Patch Changes

- cf03d7a: Never plan more chunks than elements, and round a fractional `minChunkSize` up, so no chunk is empty and every index is an integer.
- Updated dependencies [ee84e28]
- Updated dependencies [cf03d7a]
- Updated dependencies [cb88b95]
- Updated dependencies [bce1602]
  - @danielsimonjr/mathts-core@0.33.2

## 0.14.1

### Patch Changes

- 0f4f8ba: Bound worker-pool sizes, chunk loops, and matrix/FFT fan-out inputs, and reject unknown worker method names.
- Updated dependencies [ddceace]
- Updated dependencies [6818948]
- Updated dependencies [ebbc3bb]
- Updated dependencies [4eb63b5]
- Updated dependencies [127063e]
  - @danielsimonjr/mathts-core@0.33.1

## 0.14.0

### Minor Changes

- 134ff20: Implement parity issue #1649: scalar trees are evaluated column by column. Add the option `autodiff: 'forward' | 'reverse'` of `compileScalarGradient`, `compileScalarVariableGradient`, `evalDiffTreeArray`, `fitScalarParameters` and the search `fit` options, and the options `procs`, `parallelism` and `refits` of the search option `parallel`. `WorkerPool` takes `{ workerType: 'process' }` to start child processes.
- a18eac6: Add caller-opt-in multi-start Nelder-Mead worker fan-out (`ComputePool.multiStartMinimizeFanOut`, `multiStartNelderMeadChunk`, and `parallelGlobalMinimize` with `{ workerCount }`) while keeping synchronous `globalMinimize` unchanged (`#1803` Wave 4.3).
- a18eac6: Add worker-pool accelerated `parallelKendallTau` and `parallelTheilSen` async siblings backed by balanced pair-band `ComputePool.kendallTauPairs` and `ComputePool.theilSenSlopes` (Wave 4.2, #1803).

### Patch Changes

- 3daae79: Vendor `@danielsimonjr/workerpool@10.2.2` into `parallel/vendored-workerpool/` and drop the external `workerpool` runtime dependency (DR-10).
- Updated dependencies [7e29a12]
- Updated dependencies [7e29a12]
- Updated dependencies [b6c1673]
- Updated dependencies [903097d]
- Updated dependencies [903097d]
- Updated dependencies [9956377]
- Updated dependencies [829878a]
- Updated dependencies [9956377]
- Updated dependencies [a18eac6]
- Updated dependencies [3daae79]
- Updated dependencies [cd764a6]
- Updated dependencies [a18eac6]
- Updated dependencies [9956377]
- Updated dependencies [cf3396a]
- Updated dependencies [9956377]
  - @danielsimonjr/mathts-core@0.33.0

## 0.13.0

### Minor Changes

- c833fdf: Merge `@danielsimonjr/mathts-workerpool` into `@danielsimonjr/mathts-parallel`. The low-level worker pool now lives in `parallel/src/workerpool/`, and `@danielsimonjr/mathts-parallel` exports every public name of the former package (its `ParallelResult` as `WorkerParallelResult`) plus its `./worker` subpath and `browser` export conditions. The `@danielsimonjr/mathts-workerpool` package is removed from the workspace.

### Patch Changes

- Updated dependencies [c1d3ed6]
- Updated dependencies [525734a]
  - @danielsimonjr/mathts-core@0.32.0

## 0.12.3

### Patch Changes

- 0101773: ComputePool: parallelConv, distanceMatrix, parallelStatProd, mean, std, min and max read their own DEFAULT_THRESHOLD_BY_OP entries; DispatchOptions accepts a per-call taskTimeout that reaches every worker task; a timed-out worker is killed after 1,000 ms instead of after the idle timeout. Correct stale source comments in the Bessel kernels and DualTensor.mul (Closes #2678, Closes #2679).
- Updated dependencies [1db8f5a]
- Updated dependencies [b5c3a08]
- Updated dependencies [81a0d18]
- Updated dependencies [f712d08]
- Updated dependencies [0c31994]
- Updated dependencies [37dd8a8]
- Updated dependencies [2355d55]
- Updated dependencies [06c0267]
- Updated dependencies [8e10287]
- Updated dependencies [74b1ee6]
- Updated dependencies [bba1053]
- Updated dependencies [41819c8]
- Updated dependencies [80b5234]
- Updated dependencies [c6d0432]
- Updated dependencies [7f076f4]
- Updated dependencies [06d6041]
- Updated dependencies [432a0b0]
- Updated dependencies [0101773]
- Updated dependencies [b03622e]
- Updated dependencies [c77aae6]
- Updated dependencies [faf8abb]
- Updated dependencies [01620eb]
- Updated dependencies [c102550]
- Updated dependencies [2d841de]
- Updated dependencies [e6f5401]
- Updated dependencies [3f14de9]
- Updated dependencies [6aaf0dc]
- Updated dependencies [ff586ee]
- Updated dependencies [b03622e]
- Updated dependencies [59a9656]
- Updated dependencies [e01bb6f]
- Updated dependencies [81a0d18]
- Updated dependencies [957933f]
- Updated dependencies [2d841de]
- Updated dependencies [6321c2e]
  - @danielsimonjr/mathts-core@0.31.0
  - @danielsimonjr/mathts-workerpool@0.6.1

## 0.12.2

### Patch Changes

- 291a3e9: Each public data entry of `ComputePool` and `MathWorkerPool` converts an array-like argument to the array type that the entry reads, and throws a TypeError for any other value, before it picks the sequential or the parallel path. Before, `sum([1, 2, 3, 4], { forceParallel: true })` ended the Node process with an uncaught `DataCloneError`, a typed array of another element type gave wrong numbers, and `sum(1, { forceParallel: true })` gave 0. `map` and `filter` of a typed array now return a plain Array on every path. `parallelCount(1)` throws a TypeError. The workerpool package exports the guards `toFloat64Data`, `toInt32Data`, `toArrayData` and `assertArrayData`. (Refs #1142)
- Updated dependencies [291a3e9]
  - @danielsimonjr/mathts-workerpool@0.6.0

## 0.12.1

### Patch Changes

- 33acba1: `std`, `corr`, `skewness`, `kurtosis`, `describe`, the factory 2-norm, `parallelStatStd`, `parallelStatNorm`, the pool `variance` and the statistics that use the same sum now compute the result again with an exact power-of-2 scale when a sum of squares is below 2^-800 or overflows. Before, subnormal squares lost digits: `std([1e-160, 3e-160])` had a relative error of 5.6e-6, and `std` of data of order 1e-170 was 0. `skewness` and `kurtosis` do the same when the third or fourth powers leave the range. `linregress`, `linearRegression`, `partialCorrelation`, the effect sizes, the t tests, `fTest`, `bartlettTest`, `jarqueBera`, `dagostinoTest`, `acf`, `pacf`, `ljungBox`, `distance2D`, `distance3D`, `distanceND` and `gaussianKDE` use the same core helpers. `linregress` and `linearRegression` keep a finite slope when the two scales differ by more than the double range. Core adds `SQUARES_SAFE_MIN`, `ROOT_SAFE_MIN`, `squareSumsKeepDigits`, `powerOfTwoBelow`, `powerOfTwoScaleOf`, `scaleForVariance`, `divideByScale` and `stdFromSquaredDeviations`. Compat `std` and `variance` now use the functions implementations: they honour the dimension argument, the variadic form and BigNumber data, as mathjs does. (Refs #1280)
- Updated dependencies [3b2ffe6]
- Updated dependencies [ba1fdea]
- Updated dependencies [33acba1]
- Updated dependencies [789a41a]
- Updated dependencies [3b2ffe6]
- Updated dependencies [b866b34]
- Updated dependencies [789a41a]
- Updated dependencies [3b2ffe6]
- Updated dependencies [3b2ffe6]
- Updated dependencies [b866b34]
- Updated dependencies [89f1ec7]
- Updated dependencies [a7c47d4]
- Updated dependencies [3b2ffe6]
- Updated dependencies [a7c47d4]
- Updated dependencies [ba1fdea]
- Updated dependencies [b866b34]
  - @danielsimonjr/mathts-core@0.30.0
  - @danielsimonjr/mathts-workerpool@0.5.2

## 0.12.0

### Minor Changes

- 98a54f8: `ComputePool.workerCount` is 0 after `terminate()`, in agreement with `stats().totalWorkers`, and returns the configured `maxWorkers` again after `initialize()` (Refs #1016). Before: it returned `maxWorkers` (2 or 12) after `terminate()` while `stats().totalWorkers` was 0. Before the first worker starts, `workerCount` stays the configured `maxWorkers`, because block and distribution fan-out size their chunks from it. No other `ComputePool` state survives `terminate()`: `isReady()` is false and compute methods throw. The new getter `ComputePool.liveWorkerCount` gives the number of workers that run now (`stats().totalWorkers`): 0 on a fresh pool, at least 1 after `initialize()`, and 0 after `terminate()`.

### Patch Changes

- 98a54f8: `parallelEvery` and `parallelForEach` no longer throw `predicate is not defined` / `fn is not defined` on the worker path (Refs #1027). Before: both wrapped the callback in a closure, and the worker received only the closure source with a free variable, so any input at or above the parallel threshold threw. After: the `toString()` of the wrapper gives self-contained source that embeds the source of the callback, so the worker path runs. The wrapper stays a closure, so the sequential path still accepts closures and bound or native functions. `parallelEvery(Array.from({length: 200000}, (_, i) => i), x => x >= 0)` now returns `true`.
- 1629b29: `min` and `max` of a Float64Array propagate NaN on every sequential and parallel path, as the Array path and mathjs do (#1048). This change adds the core primitive `extrema`.
- 852f6e2: Four small numeric defects.
  
  - A number as the data argument of a stable reduction in core (`pairwiseSum`, `pairwiseDot`, `sumSquaredDeviations`, their `Checked` variants, `neumaierSum`, `neumaierCumsum`, `norm2`, `scaledDistance`, `extrema`) now throws a `TypeError` that names the function. A string, and an object whose `length` is not a non-negative integer, throw the same error. Before, `pairwiseSum(0)` and `sumSquaredDeviations(0)` threw `RangeError: Maximum call stack size exceeded`, and `norm2(5)` gave `0` (#1011).
  - `numberVector` rejects a value that is not an array, typed array, array-like or iterable object. The statistics, signal and linear-algebra functions that take a number vector read a number as `[]`. Before, `zscore(5)` was `[]`, `skewness(5)` was `NaN`, `trapz(5)` was `0` and `signTest(5)` was `{ statistic: 0, pValue: 1 }`. Now each throws a `TypeError` that names the function, for example `zscore: expects an array of numbers, got a number` (#1083).
  - The SVD gave wrong singular values for a matrix whose leading column entry is negative with zeros below it, because the Householder helper returned the non-orthogonal `beta = -2` for that column. Before, `norm([[-3,0],[0,1]], 2)` was `9`, and the singular values were `[9, 1]`. Now the norm is `3` and the singular values are `[3, 1]` (NumPy and mathjs). `pinv`, `lowRankApprox` and `svd` rebuild such a matrix correctly. The default `norm` of a matrix was already the spectral norm (`p = 2`), as in mathjs. A new test pins that default, and the fix above corrects its value for such a matrix: `norm([[-3,0],[0,1]])` was `9` and is `3`. `norm([[1,0],[0,2]])` is `2` (#1082, #995).
  - In `parallel`, `parallelMean`, `parallelVariance` and `parallelStd` on the sequential path pass the data to `pairwiseSum` before they read its length. A number now throws the `TypeError` of core. Before, `parallelMean(1)` gave `0` (#1011).
- Updated dependencies [fe2cf32]
- Updated dependencies [b1977e7]
- Updated dependencies [fbc5277]
- Updated dependencies [4304ad1]
- Updated dependencies [f7a4aa7]
- Updated dependencies [c4ddb8c]
- Updated dependencies [1629b29]
- Updated dependencies [2771df1]
- Updated dependencies [852f6e2]
- Updated dependencies [9a720bf]
- Updated dependencies [1906ed4]
- Updated dependencies [a5a8eff]
- Updated dependencies [aa18779]
- Updated dependencies [3929108]
- Updated dependencies [404e8a4]
- Updated dependencies [db3f34f]
  - @danielsimonjr/mathts-core@0.29.0
  - @danielsimonjr/mathts-workerpool@0.5.1

## 0.11.0

### Minor Changes

- 3e0fb02: `ComputePool.matmul` runs a product in the calling thread below 7,077,888 multiply-adds (`aRows * aCols * bCols`, 192 x 192 x 192), up from 4,096 result elements. A `thresholdByOp.matmul` value set by a user now counts multiply-adds. The matrix kernel packs two columns of B and gives the same bits as the plain triple loop. The in-process `sin`, `cos`, `tan`, `exp` and `log` run one loop per function. New `ComputePool.warmup(count?)` starts the workers before the first parallel call.
- b95de8a: **Breaking:** Node 20 is dropped (`engines.node` >=22.12); packed-consumer contract (#886, #888, #890, #893, #905, #912, #914, #916, #930).
  
  Every package sets `engines.node` to `>=22.12`, and CI tests 22.x and 24.x.
  
  Every `exports` entry gains a `default` condition equal to `import`, so `require()` of the ES build works at run time on Node >= 22.12 (`mathts-wasm` has top-level await and stays import-only). Node 22.12 prints an `ExperimentalWarning` for it; 22.13 and later do not. On Node 22.11 and earlier, `require()` reports `ERR_REQUIRE_ESM`; use `import()`. TypeScript accepts the `require()` of these packages from CommonJS under `moduleResolution: nodenext`; `node16` reports TS1471. Issue #736 closed docs-only because its acceptance allowed documenting ESM-only; the `default` condition is the `require(esm)` fix.
  
  Published `.d.ts` files name no Node, workerpool, DOM or WebGPU global, so strict `tsc` with no `@types/node` passes. The `mathts-gpu` handle types are the WebGPU global types when the consumer has them, and interfaces of the package when it has not. `mathts-workerpool` ships a `browser` build (the worker is one classic script), so a bundler pulls no Node builtin into `mathts-compat`. README code fences carry a runtime tag. `functions/evaluate` is not a size saving; use `mathts-expression` for a small bundle.

### Patch Changes

- Updated dependencies [59581d0]
- Updated dependencies [3e0fb02]
- Updated dependencies [2635bbb]
- Updated dependencies [aa76758]
- Updated dependencies [799b0fe]
- Updated dependencies [b95de8a]
  - @danielsimonjr/mathts-workerpool@0.5.0
  - @danielsimonjr/mathts-core@0.28.0

## 0.10.1

### Patch Changes

- adcebad: Packaging (G27): neutral esbuild bundles no longer resolve Node builtins (workerpool requires are indirect; natural sort is in-repo ESM). `@danielsimonjr/mathts-functions/evaluate` is the same safe evaluate as the root and a smaller bundle. Safe evaluate keeps parse, typed, createUnit, resolve, simplify, derivative, and node constructors unreachable. ESM-only migration note, GitHub blob URLs in package READMEs, and a deterministic README stats check.
- e4900c1: Fix `WorkerPool` constructor to throw synchronously when `workerScript` is missing or empty, instead of an unhandled rejection during async worker startup.
- 8d727a1: ComputePool lazy-inits workers on parallel dispatch, throws after `terminate()` on every compute method, and rejects a swapped `matmul` call before stringifying buffers. Workerpool sizes large-array chunks from `maxWorkers` with a 65,536-element floor, resolves `new URL('./worker.js', import.meta.url)`, and rewrites Vite's prebundled `/.vite/deps/worker.js` to the package worker. An in-flight `initialize()` cannot leave workers running after `terminate()`.
- a07bf29: Packaging P2 (dogfood G29): ship LICENSE in tarballs, homepage/bugs links, `exports['./package.json']`, honest `sideEffects`, JS source maps from tsdown, and workerpool types that typecheck without `@types/node` (via updated `@danielsimonjr/workerpool` patch).
- Updated dependencies [ef236dc]
- Updated dependencies [adcebad]
- Updated dependencies [17f64da]
- Updated dependencies [8d727a1]
- Updated dependencies [b5f036d]
- Updated dependencies [7247de3]
- Updated dependencies [e7939a7]
- Updated dependencies [a07bf29]
- Updated dependencies [ca97716]
  - @danielsimonjr/mathts-core@0.27.0
  - @danielsimonjr/mathts-workerpool@0.4.1

## [Unreleased]

### Patch Changes

- Fix `WorkerPool` constructor: missing or empty `workerScript` now throws a synchronous
  `TypeError` instead of an unhandled rejection when workers start.

## 0.10.0

### Minor Changes

- 2f73d66: Add a deterministic mode (issue 380). `setDeterministic(true)` from `@danielsimonjr/mathts-core` (or `config({ deterministic: true })` from functions) makes results bit-identical whether or not the WASM tier is loaded: only the WASM kernels measured bit-identical to JS (`abs` on a `Float64Array`) still run, and implicit WebGPU, worker-pool parallelism, the integration and sampling fan-outs, and the WASM matrix backend are skipped. See `docs/determinism.md`.

### Patch Changes

- Updated dependencies [2f73d66]
  - @danielsimonjr/mathts-core@0.26.0

## 0.9.0

### Minor Changes

- 2c631ff: Seven `thresholdByOp` keys are now `@deprecated`: `erfc`, `besselJ`, `normalCDF`, `spectrogram`, `fft2d`, `matrixPower` and `characteristicPolynomial`. No function reads these keys. The typed functions with these names are synchronous and do not ask the pool. The keys stay in the type, so a caller that sets them does not break. Instead of each key, use the function itself, or one of these worker paths:
  
  - `erfc`, `besselJ`, `normalCDF`: `computePool.applyKernel(x, workerKernel(name, ...params))`.
  - `spectrogram`, `fft2d`: `computePool.fftBatch`.
  - `matrixPower`, `characteristicPolynomial`: `computePool.matmul` for the products.
  
  New exported types: `ThresholdByOp`, the type of `thresholdByOp` and of `DEFAULT_THRESHOLD_BY_OP`, which carries the deprecation notes. `DeprecatedThresholdOp` is the union of the seven keys.
- 2c631ff: New export `matmulSequential(a, aRows, aCols, b, bCols)`: the sequential row-major matrix product. `@danielsimonjr/mathts-workerpool` exports it, and `@danielsimonjr/mathts-parallel` re-exports it. The inline branch of `MathWorkerPool.matmul` (below the worker threshold) now calls it, and the synchronous `matmul` of `@danielsimonjr/mathts-functions` uses it at every size. The function throws the same shape errors as `MathWorkerPool.matmul`. The worker kernel uses the same loop order, so the results are equal bit for bit.

### Patch Changes

- Updated dependencies [2c631ff]
  - @danielsimonjr/mathts-workerpool@0.4.0

## 0.8.4

### Patch Changes

- Updated dependencies [42f3c97]
  - @danielsimonjr/mathts-core@0.25.0

## 0.8.3

### Patch Changes

- Updated dependencies [e7a003e]
  - @danielsimonjr/mathts-core@0.24.0

## 0.8.2

### Patch Changes

- Updated dependencies [3628d5a]
  - @danielsimonjr/mathts-core@0.23.0

## 0.8.1

### Patch Changes

- Updated dependencies [09b4dde]
- Updated dependencies [ac4212b]
- Updated dependencies [2a6c91d]
- Updated dependencies [0de3d7a]
- Updated dependencies [2fd73e8]
  - @danielsimonjr/mathts-core@0.22.0

## 0.8.0

### Minor Changes

- 78f8a1c: `forceParallel` and `forceSequential` are honored. The standalone `parallel*` functions used to accept them and ignore them; every `ComputePool` operation now takes a trailing `DispatchOptions` (new exported type) and the functions forward their options. `forceSequential` wins when both are set, and `forceParallel` on a pool that was never initialized runs inline.
  
  `WorkerPool` isolates worker errors: only the tasks the crashed worker was running are rejected, the worker is terminated, evicted and replaced, and a healthy worker whose task is gone returns to the free list (it used to be stranded). Workers start concurrently, task ids are a counter, and `maxWorkers` must be a non-negative integer (`0` still means auto-detect; negatives and fractions now throw a `RangeError` instead of falling back to the default). A worker that crashes before it ever answers is respawned at most `WorkerPool.MAX_STARTUP_FAILURES` (3) times in a row; after that the queued tasks are rejected instead of the pool respawning forever.
  
  Shapes are validated at every size: `ParallelMatrix.multiply` and `ComputePool.matmul` check inner dimensions and buffer lengths, `transpose` and `matvec` check them before choosing a path. `histogram` requires a positive integer `bins`, skips NaN and infinite samples and puts a constant array in bin 0. `tensordot` reads `subarray` operands correctly. `ParallelMatrix` keeps an input that is already `SharedArrayBuffer`-backed instead of copying it.
  
  Length-mismatch errors share one shape, `<op>: lengths must match (<a> vs <b>)`; messages that tests or callers matched on (`Array lengths must match: ...`, `dot: vectors must have the same length`) changed.

### Patch Changes

- Updated dependencies [78f8a1c]
- Updated dependencies [78f8a1c]
  - @danielsimonjr/mathts-core@0.21.1
  - @danielsimonjr/mathts-workerpool@0.3.0

## 0.7.1

### Patch Changes

- Updated dependencies [3652c57]
  - @danielsimonjr/mathts-core@0.21.0

## 0.7.0

### Minor Changes

- 55f6b3a: Export `WorkerPool` from the package barrel. Fix its timeout and shutdown edges: a task that waits in the queue now times out and leaves the queue (it used to be skipped silently and could hang), `terminate()` cancels the timers of the tasks it rejects and stops a worker that was still starting, and `execute()` after `terminate()` rejects.

### Patch Changes

- 156e4ea: Share one implementation where two functions already ran the same algorithm: Gauss–Jordan solve (`matInv` and the matrix square-root column solver), scalar central differences (`bfgs` and `gradientDescent`), matrix rank, combination-index generation, cumulative max/min, the upper-gamma continued fraction, and chunk assembly.
  
  New public exports: `gaussJordanSolve` (matrix), `centralDifferenceGradient` and `upperGammaQ` (functions). `gaussJordanSolve` reads a missing right-hand-side entry as 0, where the old square-root column solver produced NaN. Other public names and their numeric results stay the same.
- 7e71f31: Phase 6 P6-8: shared `tensordotRange` kernel in workerpool (clone reduction).
- e591145: Sprint 2R batch 5: `ComputePool` imports workerpool `forEachMultiIndex` (G64); `dot`/`distance` share `gatedBinary`; bitwise AND/OR/XOR share `bitwiseBinary`; shifts share `bitwiseShift`. Per-op thresholds and public API unchanged.
- 19c4ba7: Export `mulberry32`, `boxMuller`, and `rowMajorStrides` from core; deduplicate tensor, functions, parallel, and worker copies.
- 58a5ec7: Consolidate chunk planning, ParallelMatrix block dispatch, and row-block gemm helpers per clone sprint batch E.
- Updated dependencies [ce66065]
- Updated dependencies [9f5a065]
- Updated dependencies [83d8074]
- Updated dependencies [d7daec0]
- Updated dependencies [7e71f31]
- Updated dependencies [e59fe83]
- Updated dependencies [19c4ba7]
- Updated dependencies [11c4559]
- Updated dependencies [a6cf17a]
- Updated dependencies [2fd47ee]
- Updated dependencies [0573f58]
- Updated dependencies [2761c87]
- Updated dependencies [9009676]
- Updated dependencies [b1bdef8]
- Updated dependencies [b2a24a0]
- Updated dependencies [1f52df2]
- Updated dependencies [2fd47ee]
- Updated dependencies [c33fca2]
- Updated dependencies [747c740]
  - @danielsimonjr/mathts-workerpool@0.2.7
  - @danielsimonjr/mathts-core@0.20.0

## 0.6.11

### Patch Changes

- Updated dependencies [61426de]
  - @danielsimonjr/mathts-core@0.19.0

## 0.6.10

### Patch Changes

- Updated dependencies [15adc89]
  - @danielsimonjr/mathts-core@0.18.0

## 0.6.9

### Patch Changes

- Updated dependencies [f31f5ee]
  - @danielsimonjr/mathts-core@0.17.0

## 0.6.8

### Patch Changes

- Updated dependencies [5b7ca6d]
  - @danielsimonjr/mathts-core@0.16.0

## 0.6.7

### Patch Changes

- 8b0f960: `ComputePool` honours its per-op thresholds (`thresholdByOp`) for every method, and a partial override keeps the other defaults.
  
  - **`unary` (`sin`, `cos`, `tan`, `exp`, `log`, `abs`, `sqrt`, `negate`, `square`), `elementwise` (`add`, `subtract`, `multiply`, `divide`), `scale` and `matmul` passed nothing to the worker pool.** The pool checks only the global `thresholdElements` (50,000). So once a pool was initialized, the `'never'` entries of these ops governed nothing: arrays of 50,000+ elements went to the workers, which the repo's own benchmarks measured at 0.12–0.65× the inline speed. And `matmul: 4_096` did not parallelize below 50,000. The bitwise family had the same bug (WS-2 addendum). These methods now apply their entry.
  - **`thresholdByOp` is merged per op, in the constructor and in `updateConfig`.** A shallow config spread replaced the whole map, so the documented `thresholdByOp: { matmul: 1_024 }` silently dropped every other default. Set an op to `undefined` to send it to `thresholdElements`.
- Updated dependencies [8b0f960]
  - @danielsimonjr/mathts-core@0.15.5

## 0.6.6

### Patch Changes

- a13ce7e: The published `.d.ts` files now carry explicit `.js` extensions on relative imports, so a consumer on `moduleResolution` `node16` or `nodenext` can use them.
  
  Declaration emit runs under `module`/`moduleResolution` `nodenext` (`tsconfig.dts.base.json`). `tsc` copies a relative specifier into the `.d.ts` verbatim and synthesises one for an inferred type, so the emit mode is what decides whether the extension is there. An extensionless relative import in `src` is now a build error instead of a silent consumer break. A NodeNext consumer type check of the packed tarballs reported 60 errors before this change (53 TS2834, 7 TS2709) and reports 0 after it.
  
  `@danielsimonjr/mathts-functions` also imports `Decimal` and `Complex` as named exports of `decimal.js` and `complex.js`. NodeNext resolves those two packages as CommonJS, where the default export is a namespace and not usable as a type (TS2709).
- Updated dependencies [a13ce7e]
  - @danielsimonjr/mathts-core@0.15.4
  - @danielsimonjr/mathts-workerpool@0.2.5

## 0.6.5

### Patch Changes

- Updated dependencies [57c8ffd]
- Updated dependencies [57c8ffd]
  - @danielsimonjr/mathts-core@0.15.0
  - @danielsimonjr/mathts-workerpool@0.2.2

## 0.6.3

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.13.0

## 0.6.2

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.12.0

## 0.6.1

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.11.0

## 0.6.0

### Minor Changes

- 000679d: Fix `variance`/`std` accuracy — was ~10⁶× worse than NumPy on large-mean data

  `variance` and `std` lost ~7 significant digits on data with a large mean: variance of 1e9-pedestal
  samples came out at **~1e-7 relative error**, where `np.var` is ~1e-13 and the true value (exact
  rationals) is representable. The deviations `xᵢ − x̄` are small but sit on a huge pedestal, so any
  error in the mean rides straight into every squared deviation.

  Root cause spanned every path: the public typed `variance`/`std` used **Welford's online algorithm**
  (`m2OfArray`), which drifted here; the parallel path (`ComputePool.variance`) used a **naive mean +
  uncorrected two-pass**; and the factory/`std` paths had naive **WASM** kernels (`statsVariance`/
  `statsStd`) that were both less accurate and — being memory-bound reductions — not faster.

  Fixed with a new `sumSquaredDeviations` primitive in `@danielsimonjr/mathts-core`: the **corrected
  two-pass** — mean via pairwise summation, then `Σd² − (Σd)²/n`, where the correction term cancels the
  residual mean-bias exactly. Wired into every path (typed `variance`/`std`, `ComputePool.variance`,
  the factory `variance`, and `std = sqrt(variance)`); the naive WASM fast paths are retired. Now
  **machine-precision (relErr ~0), beating NumPy's uncorrected two-pass** — verified against exact
  rationals and live NumPy. Everything built on variance (`std`, `zscore`, `parallelStatCorr`, …)
  inherits the fix.

### Patch Changes

- Updated dependencies [000679d]
  - @danielsimonjr/mathts-core@0.10.0

## 0.5.1

### Patch Changes

- Updated dependencies [397493e]
  - @danielsimonjr/mathts-core@0.9.0

## 0.5.0

### Minor Changes

- a726fd7: Numerically stable `dot`, `distance`, and `cumsum` (NumPy/SciPy accuracy audit follow-up)

  Three new stable primitives in `@danielsimonjr/mathts-core` (`core/src/numeric/stable.ts`),
  wired into the public reduction paths so every caller inherits the fix:

  - **`pairwiseDot(a, b)`** — pairwise (cascade) dot product. The naive `Σ aᵢ·bᵢ` loop carries
    O(n)·ε error; measured ~18× worse than `np.dot` on an ill-conditioned dot (large mean × small
    factor, n = 10⁶). `dot` (both the `number[]` and `Float64Array` paths) now sums pairwise —
    at NumPy parity for the same flop count.
  - **`scaledDistance(a, b)`** — BLAS `dnrm2`-scaled Euclidean distance. `distance` was
    `sqrt(Σ(aᵢ−bᵢ)²)`, which **overflows to `Infinity`** for large inputs and **silently flushes
    to `0`** for tiny ones (NumPy's `linalg.norm` has the same bug). Now scales on the largest
    _difference_ seen: `‖[1e200]×4 − 0‖ = 2e200` and `‖[1e-200]×4 − 0‖ = 2e-200`, both exact,
    where naive squaring (and NumPy) get `inf`/`0`.
  - **`neumaierCumsum(xs, out)`** — Neumaier-compensated cumulative sum. A prefix scan is inherently
    sequential (pairwise doesn't apply), so `np.cumsum` accumulates naively and its tail drifts
    O(n)·ε (relErr ~1.3e-11 over 10⁶ terms). `cumsum` now carries a running compensation — exact
    prefixes for a few extra flops per element, a strict improvement over NumPy.

  Fixed on **every layer a consumer can reach**, not just the typed one: the public `distance` and
  `cumsum` a caller imports resolve to the mathjs _factory_ implementations (`geometry/distance.ts`,
  `statistics/cumsum.ts`), which were separate naive code paths from the typed `parallelStat*` ones —
  the same "wrong layer" trap that first bit `sum`. Both now route flat plain-number inputs through
  the stable primitives (retiring two naive WASM scans that carried the overflow bug); the generic
  `BigNumber`/`Complex`/multi-dim paths are unchanged. The compat-registry `dot` (`matrix/dot.ts`
  `_denseDot`) gets a plain-1D-numeric pairwise fast path too.

  No API removals; `dot`/`distance`/`cumsum` signatures and results are unchanged in the safe range.

### Patch Changes

- Updated dependencies [a726fd7]
  - @danielsimonjr/mathts-core@0.8.0

## 0.4.0

### Minor Changes

- b8bf018: **Numerical accuracy: `sum` / `mean` were ~46,000× less accurate than NumPy. Fixed.**

  `sum` accumulated naively (`s += x`), so its error grew as **O(n)·ε**. NumPy uses pairwise
  summation, whose error grows as **O(log n)·ε**. Measured on 1e6 copies of `0.1` (exact answer
  100000):

  | accumulation              | relative error                      |
  | ------------------------- | ----------------------------------- |
  | naive (what shipped)      | **1.3e-11**                         |
  | **pairwise (now)**        | **2.9e-16** — identical to `np.sum` |
  | `fsum` (new, compensated) | **0** — exact                       |

  `mean`, `std`, and `variance` all inherit `sum`'s error, so this was the single largest accuracy
  defect in the library. Pairwise costs the _same number of additions_ — measured 1.03× **faster**
  than the naive loop (eight independent accumulators break the serial dependency chain). There was
  no trade here; the naive version was simply worse.

  **`norm(x, 2)` no longer overflows or underflows — and NumPy still does.** The obvious
  `sqrt(Σxᵢ²)` squares before it adds, so it dies well inside the representable range. MathTS now
  uses LAPACK's `dnrm2` scaling:

  ```ts
  norm([1e200, 1e200, 1e200, 1e200], 2); // 2e200    (np.linalg.norm: inf)
  norm([1e-200, 1e-200, 1e-200, 1e-200], 2); // 2e-200   (naive squaring: 0 — silently wrong)
  ```

  The underflow case is the dangerous one: a plausible `0` rather than an obvious `inf`.

  **New: `fsum(x)`** — exactly-rounded summation (Neumaier), the equivalent of Python's `math.fsum`.
  Pairwise cannot recover a value catastrophic cancellation has already destroyed:

  ```ts
  sum([1e16, 1, -1e16]); // 0  (np.sum gives 0.0 too — the 1 is annihilated by the 1e16)
  fsum([1e16, 1, -1e16]); // 1  (exact)
  ```

  ~2–4× slower, so it is opt-in. Reach for it when the result is a small difference of large terms.

  **`@danielsimonjr/mathts-core`** now exports the primitives directly: `pairwiseSum`, `neumaierSum`,
  `norm2`.

  **`@danielsimonjr/mathts-parallel`** gains a dependency on `core` for these primitives, and its
  `ComputePool.sum` / `.norm` sequential paths use them (0 new cycles).

### Patch Changes

- Updated dependencies [b8bf018]
  - @danielsimonjr/mathts-core@0.7.0

## 0.3.4

### Patch Changes

- 8e9aadb: **Fix: published type declarations did not compile for consumers.**

  A consumer building with `skipLibCheck: false` could not compile against these packages:

  - `TS7016` — the `workerpool` fork declares `types: types/index.d.ts`, but that is a build
    output never committed and never generated for a `github:` dependency, so the module
    resolved fully **untyped**. `@danielsimonjr/mathts-workerpool` now ships a canonical ambient
    declaration (`workerpool.d.ts`) from `dist/` and references it from its own `index.d.ts`, so
    types resolve the same way for us and for consumers. The internal `paths` shims that had
    papered over this (compile-time only, never shipped) were removed, ending the two-tier
    reality where our builds passed and consumers' broke.
  - `TS2665` — `matrix`'s emitted `.d.ts` contained an illegal `declare module 'workerpool'`
    augmentation, inlined by the dts bundler from **516 stale generated `.d.ts` files that had
    accumulated inside `src/`** (untracked `tsc` emissions shadowing their sibling `.ts`). These
    were being picked up as build input and corrupting the published surface. Removed.

- Updated dependencies [8e9aadb]
  - @danielsimonjr/mathts-workerpool@0.2.1

## 0.3.3

### Patch Changes

- 7b2b651: Remove 8 dead (unreachable, unexported, untested) source files surfaced by the upgraded dependency-graph tool: `expression` `ArgumentsError.ts`; `functions` `utils/{function,log,lruQueue,bignumber/constants}.ts` (a closed import subgraph reachable from nothing); `matrix` `types.ts`; `parallel` `workers/compute.worker.ts` (a superseded worker never built — `matrix.worker.ts` is the live one); `wasm` `env/abort.ts` (a custom AssemblyScript abort handler never wired via asconfig, tree-shaken by `asc`). None were reachable from any package entry point or build root, so the published bundles are byte-identical; this is a source-tree cleanup. Verified: build 22/22, wasm build, typecheck 28/28, test 44/44, eslint clean.

## 0.3.2

### Patch Changes

- 538c672: WS-2 addendum: the seven bitwise ops (`bitAnd`/`bitOr`/`bitXor`/`bitNot`/`leftShift`/`rightArithShift`/`rightLogShift`) gated via a **nameless** `shouldParallelize(len)` — the untested global 50 000 threshold. Benchmarked (`tools/benchmarks/ws2-bitwise-ops.mjs`, medians of 9 interleaved reps): the worker path loses 7–25× at every size up to 4M elements (0.04–0.15× — Int32Array element-wise is maximally memory-bound). All seven are now named `OpName`s set to `'never'`, and the methods pass their op name so the entries govern — inline execution for every caller (a speedup at ≥50k sizes that previously dispatched to workers). Worker-kernel test coverage is preserved via an explicit per-op-map override in the forced-parallel suite.

## 0.3.1

### Patch Changes

- 6cd4dfd: WS-2 threshold-retune completion: the five `OpName`s absent from `DEFAULT_THRESHOLD_BY_OP` (`histogram`, `transpose`, `matvec`, `outer`, `integrateChunk`) silently rode the untested 50 000 global threshold — and the first four `ComputePool` methods dispatched to the worker pool **unconditionally** (no `shouldParallelize` gate), paying worker copy overhead on every call. Benchmarked (`tools/benchmarks/ws2-missing-ops.mjs`, medians of 9 interleaved reps): histogram 0.23–0.56×, transpose 0.01–0.28×, matvec 0.00–0.05×, outer 0.01–0.50× at every size up to 4.2M elements — memory-bound/copy-dominated, no break-even. All five are now `'never'`, and the four methods gate with an inline sequential fallback (numerically identical, dimension validation preserved) — a significant speedup for every caller. `integrateFanOut` remains caller-opt-in via `workerCount`; its entry documents that cheap integrands lose ~50–100× (expensive ms-scale integrands are the one case the fan-out pays). Every `OpName` now has an explicit, benchmark-sourced threshold.

## 0.3.0

### Minor Changes

- - **feat (GC14):** export `DEFAULT_THRESHOLD_BY_OP` as the canonical, benchmark-tuned
    per-op parallelization-threshold source of truth; `ThresholdDispatcher` now derives
    its overlapping `matmul` threshold from it (was 10000, now the canonical 4096) so
    the two threshold mechanisms cannot silently diverge.

## 0.2.2

### Patch Changes

- Switch inter-package dependencies from exact pins to caret (`^`) ranges so compatible patch releases of MathTS packages propagate without a full-tree republish.

## Unreleased

### Tests

- Raised line coverage of the active parallel modules to ≥90% (parallel subtotal
  ~67% → ~99%). Added worker-dispatched (parallel-path) tests for `ComputePool`
  (`pow`/`sign`/`tensordot` via `applyKernel`, the `integrateFanOut` /
  `distributionSampleFanOut` fan-outs, `fftBatch`, `distanceMatrix`,
  `applyKernel`/`applyKernel2`, `prod`, `exec`, the `workerCount` getter, and the
  remaining bitwise length-mismatch guards) and for `ParallelMatrix`
  (`multiply`/`add`/`subtract`/`elementMultiply`/`scale`/`dotProduct`/`sum`/
  `transpose` parallel and sequential paths, SharedArrayBuffer toggle, `getStats`,
  and live-pool reconfiguration). Filled the `ThresholdDispatcher.calculateChunks`
  per-category branches, the unbalanced `chunkArray` path, and `parallelTan`.
  All new tests assert parallel results against a sequential oracle.
- De-flaked the `WorkerPool.execute()` timeout test: removed the brittle
  `elapsed >= 40ms` wall-clock lower bound (a scheduling/`Date.now()`-resolution
  race) and kept the correctness contract (rejects with a timeout error + the
  hung worker is terminated), relying on the test timeout as the hang guard.

## 0.2.1

### Patch Changes

- Pin `@danielsimonjr/mathts-workerpool` to an exact version instead of `*`, so a matched package set always installs together.

## 0.2.0

### Minor Changes

- 65c12de: Fix and extend parallel execution.
  - **workerpool** — `MathWorkerPool` created its pool with `createPool(null)`, so
    workerpool loaded its generic worker instead of the MathTS kernels and every
    named-kernel dispatch threw `Unknown method`. The built `dist/worker.js` is
    now resolved and loaded, so the parallel layer runs in workers for the first
    time. Float64Array chunking is fixed (`subarray` shared the whole buffer →
    `slice`). Adds the generic `applyKernel` (unary) and `applyKernel2` (binary)
    worker kernels and a batched-FFT kernel (`fftBatchChunk` / `fftBatch`).
  - **parallel** — `ComputePool` exposes `applyKernel` / `applyKernel2` / `fftBatch`.
  - **functions** — parallel `Float64Array` overloads for all 10 distribution
    functions and all 28 special functions; `parallelFFTMagnitude` /
    `parallelFFTPower` now dispatch to worker threads; `spectrogram`, `fft2d`, and
    `parallelConv` (with `parallelXCorr` / `parallelAutoCorr`) dispatch their
    independent FFTs to the worker pool; `parallelFFT` / `parallelIFFT` run a
    genuinely parallel single transform via a four-step decomposition. Completes
    the element-wise `Float64Array` overloads across arithmetic and trigonometry,
    and adds a parallel `parallelStatProd` reduction. Adds the parallel all-pairs
    `distanceMatrix` geometry function and the WebGPU-accelerated matrix
    operations `gpuMatmul`, `gpuAdd`, `gpuTranspose`, and `gpuScale` (new async
    exports, transparent CPU fallback, f32 GPU path).

    **Breaking:** `characteristicPolynomial`, `matrixPower`, `matrixLog`,
    `polarDecomposition`, `jordanForm`, `spectrogram`, `fft2d`, `parallelIFFT`,
    and `parallelStatProd`'s `Float64Array` overload are now async — their
    O(n^3) products / FFT batches / reductions are offloaded to the worker pool.

### Patch Changes

- Updated dependencies [65c12de]
  - @danielsimonjr/mathts-workerpool@0.2.0

## 0.1.3

### Patch Changes (Security — additive)

- 862ae30: `WorkerPool.execute()` now accepts an optional `timeoutMs`
  argument. When the worker does not reply within `timeoutMs` the pool
  calls `worker.terminate()`, evicts the dead worker from its rosters,
  spawns a replacement so capacity is preserved, and rejects with
  `"Worker task timed out after Nms"`. Pass `0` or omit to keep legacy
  untimed behaviour. Closes a DoS vector where a hung worker could block
  the queue indefinitely. Adds `parallel/tests/WorkerPool.timeout.test.ts`
  (2 tests).

## 0.1.1

### Patch Changes

- e771b4e: Fix all pre-existing build, typecheck, and configuration issues across the monorepo.

  ### assembly/ (WASM)
  - Fix AssemblyScript build: prefix 114 bare math calls with `Math.`, fix abort path in asconfig.json
  - Add 6 missing inverse trig methods to Complex class (asin, acos, atan, asinh, acosh, atanh)
  - Fix complex_pow calling wrong method (pow → powReal for f64 args)

  ### expression/
  - Enable build: fix broken types.ts import, create tsconfig.json, restore build script
  - Copy shared mathjs utils into package, fix 60+ import paths
  - Export missing types (CompiledExpression, StringOptions), clean up unused @ts-expect-error directives

  ### parallel/ + matrix/ + compat/
  - Fix typecheck failures caused by workerpool shipping raw .ts sources
  - Create workerpool type stub (parallel/types/workerpool.d.ts) with full declarations
  - Redirect workerpool resolution via tsconfig paths in all affected packages

  ### All packages
  - Add @types/node to all 7 workspace package devDependencies
  - Add vitest.config.ts to 5 packages missing local test configs
  - Fix missing beforeAll/afterAll imports in ParallelMatrix tests

- Updated dependencies [e771b4e]
  - @danielsimonjr/mathts-workerpool@0.1.1
