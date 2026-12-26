# Ownership of the functions API

[Tracker #3094](https://github.com/danielsimonjr/MathTS/issues/3094) covers the public functions entry points, their implementation packages and the dispatch code that connects them. Paths below are relative to the repository root. Each numbered section corresponds to a child issue.

## Package changes

The importing package appears first in each dependency below. The functions package depends on signal, statistics, matrix, units and GPU. None of these packages imports functions at runtime. Geometry already owns its implementations and keeps the existing public re-export through `functions/src/geometry/index.ts`.

### #3101 · Signal processing

`signal/src/signal/` owns the transforms, filters, spectral routines, correlation and wavelets. `signal/src/typed/signal-processing/` provides typed entry points. The package uses geometry for matrix rows and statistics for analysis. Standalone calls run with JavaScript fallbacks. Importing functions installs its WASM bridges from `functions/src/typed/signal.ts` (#3103). GPU dispatch reads the caller's deterministic setting (#3104).

The signal root aliases `fft` and `ifft` to `parallelFFT` and `parallelIFFT`. The functions root keeps its boxed FFT factories and exposes the parallel pair under their own names. Both use the same Float64 core from `signal/src/signal/transforms/fft-core-f64.ts`. Keep the signal entry independent of the functions registration sequence. `functions/src/index.ts` re-exports operations and types directly from `@danielsimonjr/mathts-signal/internal/domain`. Functions that need individual kernels import them from `@danielsimonjr/mathts-signal/internal`. This lets image, control and interpolation callers reuse the filter, solver, spline and transform primitives without a reverse dependency.

Exercise the isolated tarball in `tools/test/packed-consumer.test.mjs`, the standalone aliases and factories in `signal/tests/standalone.test.ts`, and the length, axis and normalization oracles in `functions/tests/signal/fft-completeness-1695.test.ts`.

### #3102 · Matrix factories and adapters

`matrix/src/bridge/matrix-factories/` owns the boxed builders, iteration, shape operations and linear algebra factories. Keep `pinv` and `sqrtm` there. They use injected operations and belong with the boxed algorithms. The linalg package already forwards matrix operations. Sending these factories through it would add another dependency for the same implementation.

`functions/src/matrix-functions/` keeps the adapters that depend on statistics selection, geometry rows, the boxed FFT interface or both matrix families. Importing those packages back into matrix would introduce cycles. The dot and Kronecker entry points remain available to consumers (#3098). The empty-matrix regression in `functions/tests/matrix-functions/linear-algebra/dogfood-1230-empty-inv-det.test.ts` checks that a 0 × 0 determinant is one, inverse preserves storage and non-square empty inputs reject.

### #3104 · GPU dispatch

`gpu/src/dispatch/` owns the kernels and WebGL2 fallback. `gpu/src/internal.ts` takes a live deterministic-mode predicate from functions and signal. Each implicit operation checks it before dispatch, even with an explicit GPU preference. Direct GPU operations remain available. This preserves the dependency-free GPU foundation. Check the policy with `functions/tests/gpu-kernels/deterministic.test.ts`, the serialized resource lifetime with `gpu/tests/gpu-chain-lifecycle-pin.test.ts` and the WebGL2 elementwise and FFT oracles with `gpu/tests/webgl2-fallback.browser.test.ts`.

### #3105 · Unit conversion

The units package exposes `createTo`, `createToBest` and `createCompatToBest` through its internal entry. `functions/src/factories/dependencies.ts` supplies them to the existing activation sequence. The matrix constructor remains injectable. `units/tests/conversion.test.ts` checks dimensions, canonical values, comma-separated and array targets, the compat offset of 1.2 and explicit overrides. The public typed integration tests remain in `functions/tests/unit-functions/`.

### #3106 · Statistics

**Migration.** Change imports from `@danielsimonjr/mathts-statistics/kernels` to `@danielsimonjr/mathts-statistics`. The package root includes the former kernel exports. The [statistics API](../api/statistics.md) is the single reference for this surface.

Statistics owns the reductions and ranked extrema. `functions/src/statistics/acceleration.ts` installs the host-specific sort, special-function, elementwise, polynomial and fitting hooks. Keep the ordered-reductions entry for the five leaf traversal helpers. Test the independent fallback before registering acceleration and preserve the separate native and selected empty-input errors in `functions/tests/statistics/corr-selected-2669.test.ts`.

### #3110 · Sampling

`statistics/src/probability-laws/` owns the sampling factories, including matrix creation and weighted selection. The caller supplies live configuration through the factory scope. This keeps the generator shared across mixed calls and isolates scoped seeds from the process sequence. Replaying a seed must restart the sequence, including repeated assignment of the same seed. Keep the scoped tests in `functions/tests/probability/random-seed-config.test.ts` and the allocation, validation and storage checks with the sampling code.

## Dispatch, evaluation and host adapters

### #3098 · Root and evaluator entry points

Keep the root aggregation in `functions/src/index.ts`. It exposes the typed and domain APIs and adds CAS downstream of evaluation. The focused `functions/src/subpath-evaluate.ts` forwards the evaluator, parser, compiler and serialization helpers from `support/evaluate.ts`. It still needs the function table. Importing the root back into that table would pull CAS into its own dependencies.

The six code entries in `functions/package.json` resolve to these files under `functions/dist/`. The additional `./package.json` entry points directly to the manifest.

| Entry                           | Runtime                            | Declaration                          |
| ------------------------------- | ---------------------------------- | ------------------------------------ |
| `.`                             | `index.js`                         | `index.d.ts`                         |
| `./evaluate`                    | `subpath-evaluate.js`              | `subpath-evaluate.d.ts`              |
| `./internal/dot`                | `dot.js`                           | `matrix/dot-traversal.d.ts`          |
| `./internal/factories`          | `factories/internal.js`            | `factories/internal.d.ts`            |
| `./internal/kron-arrays`        | `matrix/kron-arrays.js`            | `matrix/kron-arrays.d.ts`            |
| `./internal/ordered-reductions` | `statistics/ordered-reductions.js` | `statistics/ordered-reductions.d.ts` |

All twelve targets existed in the built package. Keep the dot and Kronecker declaration copies in `functions/scripts/copy-public-types.mjs` and the internal paths used by compat. The root and focused parser produced the same tree text for `trace([1,2;3,4])`. Direct and compiled evaluation both returned 5 on each entry. Shared names on the two entries are intentional. Keep one public binding for overloads such as `addVertex` (#3129) and keep factory aliases internal (#3100). Check packaging with `node --test tools/test/packed-consumer.test.mjs`.

### #3099 · Typed dispatch

Preserve the merge order in `functions/src/typed/index.ts`. Later spreads can replace earlier names. The following rows follow the construction of `typedFunctions`, which is narrower than the file's complete set of re-exports.

| In merge order           | Implementation and registration                                                                                                                                             |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arithmetic, trigonometry | Import the registries from arithmetic/internal and trigonometry.                                                                                                            |
| Statistics, signal       | Keep typed entry adapters in functions. Statistics owns the reduction kernels. Signal owns the transform algorithms and receives acceleration hooks from functions (#3101). |
| Selected combinatorics   | Keep the explicit list from `typed/combinatorics.ts` between signal and special functions. Replacing it with a spread would change the name set.                            |
| Special, distributions   | Keep special dispatch local. Statistics supplies distribution implementations and `typed/distributions.ts` registers their worker kernels.                                  |
| Algebra, unit            | Keep algebra and unit dispatch here. The shared Unit class comes from core.                                                                                                 |

Bitwise, logical, complex, set, relational, string and probability expose separate typed registries. Geometry forwards to geometry. Polynomial, integration, interpolation, numeric, graph, hypothesis, matrix and array helpers are separately selected exports. Keep the worker and GPU controls at the integration layer. Use `typed/expression-eval-barrel.ts` for the evaluator's selection so it does not import the full GPU opt-in surface.

In `typed/signal.ts`, retain the order of loading prerequisites, wiring host acceleration and exposing the signal registry. A transform such as `fftCoreFloat64` can be consumed from signal/internal. Its owner needs neither the umbrella registry nor its worker initialization. The public overload check is `node functions/scripts/gen-public-overloads.mjs --check`. The test `functions/tests/typed/expression-adapters/typed-sync-matrix-helpers.test.ts` checks synchronous matmul, transpose, matvec and outer results and compares matmul to the explicit worker path above 4,096 elements.

### #3100 · Factory activation

Keep `functions/src/factories/index.ts`, `dependencies.ts` and the activation tiers together. Each tier reads bindings installed on the same `factoryScope`, including `typed`, live config, constructors, conversions and arithmetic operations.

| Tiers | Order-sensitive work                                                                                              |
| ----- | ----------------------------------------------------------------------------------------------------------------- |
| 01–02 | Install unary and scalar functions, callbacks and basic reductions.                                               |
| 03–06 | Wire matrix builders, shape, comparison and collection handlers, then inject the wider scope.                     |
| 07–09 | Register factorial, set size and sort, then Stirling numbers and permutations, then Bell numbers.                 |
| 10–12 | Install node constructors and transforms before expression operations, then subtract, divide and dependent types. |
| 13–15 | Bind indexed slices and solver support before dependent solvers, symbolic operations and set union.               |
| 16–19 | Install rotationMatrix and Schur before rotate and Sylvester, then Lyapunov and physical constants.               |

Move self-contained creators through `dependencies.ts`, as with matrix builders (#3102). Leave activation, conversions and aliases in order. The plugin in `functions/tsdown.config.ts` combines the sources into one module and rewrites tier imports. Changing that sequence requires updating the plugin and testing the bundle, including the side-effect imports of tiers 08–10. No plugin change is needed for a creator whose binding stays the same.

The built `internal/factories` exported `factory_compatBridge`. No `factory_*` name appeared on the root, and `cumsum`, `ctranspose` and `createUnit` each matched its internal alias by identity. Keep the compat signal adapters on that path.

### #3103 · WebAssembly ownership

Keep the AssemblyScript kernels and binary build in `assembly`. Core already owns shared artifact lookup and loading primitives in `core/src/platform/wasm-loader.ts`. Keep the caller URL, browser probes, singleton, dispatch policy and ABI adapters in `functions/src/wasm/`. The package copies its own binary and manifest via `functions/scripts/copy-wasm.mjs`. Moving just the loader would change the base URL and could give the bridges a different loaded module.

The browser path in `resolve.ts` probes both `wasm/` and `dist/wasm/` at each level. The signal and interpolation hooks can be passed into signal while the host retains memory management and fallback selection. Keep the normal-equations bridge with its typed callers until another owner ships the binary and can satisfy the same loading contract.

In the built package a missing file returned false, a bad SHA-384 manifest rejected, and a fresh default load succeeded in the same process. The Chromium test in `functions/tests/wasm/elementwise-wasm.browser.test.ts` exercised a real binary above the dispatch threshold and fallback below it. `load-wasm.test.ts` checks initial opt-in state, the enabled absolute-value kernel and the disabled bitwise kernel.

### #3108 · Scalar fitting and worker orchestration

Keep expression-backed regression, evolution, score selection and fitting together in `functions/src/scalar/`. The expression package owns the node types. `fit-scalar.ts` calls BFGS and local optimizers in numeric, and `scalar-dimension.ts` uses its rational nullspace solver. Moving search into expression would require reversing those edges. Only extract the numerical solvers when they can be consumed independently.

Keep pool creation, worker URL resolution and batching in `scalar-batch-parallel.ts` over parallel's WorkerPool. `scalar-batch-parallel.test.ts` checks the serial path below the threshold, dispatch at the threshold and input order after reordered replies. `fit-scalar-robust-loss-extended-pin.test.ts` pins the fixed parameter at its bound during gradient scattering.

### #3109 · Shared helpers

Keep local guards in `functions/src/shared/is.ts`. Its measured inlining regression and `functions/tests/shared/is-guards-local.test.ts` rule out replacing the hot path with core re-exports. Keep structural types, key validation and option checks local to their consumers. Preserve the existing forwarding of allocation limits from matrix, loop limits from core and vector transforms from geometry.

Keep symbolic branding and orthogonal-polynomial construction with their current consumers until a common symbolic owner exists. Review fraction parsing separately from arithmetic. Any shared replacement must reproduce both repeating-decimal syntaxes and zero-denominator errors in `functions/tests/shared/fraction-parse.test.ts`.

### #3111 · Evaluation and configuration

Keep `functions/src/support/evaluate.ts` above factory activation, the transform registry and the curated typed expression exports. Keep `config-api.ts` at the same boundary so the compiler uses the current number configuration. Avoid adding native chaining, help or scalar front rendering to the focused entry. The renderer already consumes scalar and factory code and can move only with those dependencies.

`functions/tests/support/run-with-config.test.ts` checks that the compiler never reuses a parse made with another number configuration and that nested overlays restore in reverse order, including exceptional exits.

### #3112 · Formatting and radix conversion

Keep the format and print factories over `functions/src/string/print-format.ts`. Display formatting still needs matrix unit detection and local complex and matrix guards. Keep the `DisplayFormatOptions` export in support. Core can own additional conversion primitives once they cover the BigNumber and word-size rules.

`bin-hex-oct-bignumber.test.ts` checks exact digits above 2⁵³ and rejection of fractional BigNumbers with a word size. `typed-string.test.ts` checks nested properties, precision and unknown placeholders.

### #3113 · Logical operations

Keep `functions/src/logical/` factories for the injected matrix algorithms. The and, or and xor imports of matrix dispatch options are type-only. Public `typed/logical.ts` uses matrix collection rows. Preserve the separate nullish selection rules when sharing traversal code. The scalar cases in `typed-logical.test.ts` preserve zero, false and the empty string and replace null and undefined. A built-package check returned the original sparse left operand for matching shapes and raised `DimensionError` for a mismatch.

### #3114 · Bitwise operations

Keep `functions/src/bitwise/` as the factory layer over core scalar operations. Matrix dispatch options are type-only. `typed/bitwise.ts` uses parallel's synchronous array operations and imports the BigNumber rejection helper from `rightLogShift.ts`. Keep both selected and ordinary logical-shift creators available to the registry. `typed-bitwise.test.ts` distinguishes BigNumber arithmetic shifts from unsupported logical shifts. For negative and positive Int32 inputs, element-wise AND, OR, XOR and all three shifts matched the scalar results converted to signed 32-bit storage.

### #3115 · Comparison and tolerance

Keep the live configuration and typed registrations in functions. `functions/src/relational/equalScalar.ts` delegates to matrix's `scalarEquality`. `typed/relational.ts` also consumes the local mixed-storage comparison and natural sort helpers. A future move of comparison traversal must preserve sparse handling without freezing tolerance at initialization.

`relational-live-tolerance-1844.test.ts` exercises process settings and temporary overrides. `relational-collections-975.test.ts` checks element-wise unequal on sparse pairs and dense matrix/scalar pairs.

### #3116 · Set factories

Keep the set factories and `functions/src/set/flatten-pair.ts` together. Core supplies flattening and the dispatch substrate. The local matrix and numeric imports describe types. Union and symmetric difference share the empty-side shortcut. Extending it to intersection would change its result. `set-flatten-pair.test.ts` checks zero combiner calls on an empty side, one call after flattening two nonempty nested inputs and distinct overlap results for the two factories.

### #3117 · Complex unary wrappers

Keep the three named creators in `functions/src/complex/` for activation and leave the implementation in matrix's `complexRows`. Argument calculation has its own factory. A further move would only relocate the names unless registration changes. `typed-complex.test.ts` checks the projections and conjugate. `dogfood-1264-unary-container.test.ts` checks arrays, dense and sparse storage and preservation of a 0 × 3 shape.

### #3129 · Composite operations

Keep the public bindings in `functions/src/composite/index.ts`. The files have different dependency directions.

| Exports                                                                                                                                         | Decision                                                                                                                                                                                                         |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hilbertMatrix`, `invHilbertMatrix`, `pascalMatrix`, `dftMatrix`, `hankelMatrix`, `blockDiag`, `fiedlerMatrix`, `leslieMatrix`, `helmertMatrix` | Candidates for a coordinated matrix constructor move. Keep the closed-form implementations together for now, with the core complex type and allocation checks.                                                   |
| `hadamardMatrix`, `HadamardMatrix`, `HadamardMatrixOptions`                                                                                     | Retain the two ordering defaults and signal helpers `bitReverse` and `checkOptions`. Avoid a matrix-to-signal dependency.                                                                                        |
| `khatriRao`, `subspaceAngles`, `signm`, `fractionalMatrixPower`, `choleskyUpdate`, `choleskyDowndate`                                           | Keep the geometry-backed native row adapter above matrix. The extra operations also use typed matrix exponential, logarithm and singular values. Extract only after separating input normalization from kernels. |
| `nanmedian`                                                                                                                                     | Forward directly from statistics/internal/analysis.                                                                                                                                                              |
| `addVertex`                                                                                                                                     | Keep one dispatcher in `domain-unified.ts`. A PDEGeometry instance selects geometry insertion. Other graph inputs go to addGraphNode with optional attributes. Neither domain imports the other.                 |

Through the built root, adding two graph nodes gave two nodes and inserting a point on a rectangle edge gave five vertices. `hilbertMatrix(2)` returned rows [1, 1/2] and [1/2, 1/3], and `nanmedian([1, NaN, 3])` returned 2. Use the composite special-matrix, graph object and PDE geometry tests when changing these boundaries.

## Decisions about additional packages

The twelve decisions below compare existing owners, selected shared implementations and separate packages. Keep the current public imports. Any new package needs its own maintainer decision under [#3049](https://github.com/danielsimonjr/MathTS/issues/3049). The [Lean roadmap](../roadmap/LEAN_INTEGRATION_PLAN.md) describes the five proposed additions and the scope of #3050.

### #3107 · Numerical solvers and interpolation

**Keep solver dispatch in functions and share interpolation with signal under #3101.** In `functions/src/numeric/root-finding/fsolve.ts`, the step solves `linsolve(J, rhs)`. The `typed/numeric.ts` barrel exposes `typed/numeric/root-finding.ts` and also forwards `solveDAE`, `solveDDE` and `solveParabolicPDE` from `numeric/ode/`. Moving the entire numeric folder behind that same barrel would create a reverse import. Keep both sides in functions and preserve the ODE names and option types. A future solver split would first need a lower-level linear solve callable without typed dispatch.

The shared `interp1d.ts` implementation needs `fftExactFloat64` in both directions for `interpft`. Keep that implementation beside the FFT in signal, with functions forwarding the existing interpolation API. Natural cubic splines use `tridiagSolveDispatch` for three or more knots. Signal can use the JS solver alone and accept the accelerated implementation from functions (#3103).

**Verification.** `functions/tests/numeric/splines-and-interpolation/ppoly-and-1d-oracle.test.ts` compares Fourier resampling at lengths 16 and 24. It does not establish which solver executed. `functions/tests/wasm/typed-interpolation-wasm.test.ts` checks unloaded fallback, calls to the accelerated tridiagonal export and spline agreement against JS. Recheck standalone interpolation without loading the host.

### #3118 · Number theory

**Keep arithmetic functions, sequences and integer-matrix adapters in functions.** In `functions/src/numbertheory/sequences.ts`, Narayana and Delannoy numbers call `binomialBig`, which converts its arguments to bigint. The `combinatorics/bigint-binomial.ts` forwarding module leads to `statistics/src/counting/bigint-binomial.ts` through `statistics/internal/analysis`. Keep that single implementation. The local `arithmetic-functions.ts` uses `divisorSigmaBigInt` from combinatorics, while `isPrime.ts` supplies the primality predicate used there. Keep these links inside one workspace as described in #3119.

The public `hermiteNormalForm` and `smithNormalForm` wrappers in `integer-matrices.ts` call matrix’s `HermiteReduce` and `SmithReduce`. Preserve the row-style Hermite matrix and the Smith result with `D` and `invariants`. `functions/tests/numbertheory/integer-matrices.test.ts` covers the reference Hermite result, identity, invariant factors, diagonal divisibility and determinant magnitude.

### #3119 · Counting, permutations and Boolean operations

**Keep the public combinatorics layer in functions.** Maintain one implementation per operation. Statistics owns exact counting kernels such as `binomialBigInt` and `factorialBigInt`. In functions, `combinatorics/integers.ts` owns `divisorSigmaBigInt` and delegates primality via `isPrimeExact` to `numbertheory/isPrime.ts`. Number theory calls back into the divisor and counting helpers (#3118). A package split along the directory line would turn those two directions into a cycle. Before any future split, isolate the mutually used integer primitives below both consumers without importing the typed entry point.

Keep `combinatorics/list-sets.ts` with its `typed/wolfram-lists/helpers.ts` dependency on `StructuralBucketMap`. Permutations and Boolean operations can retain their existing exports. Under `functions/tests/combinatorics/`, use `exact-integer-results-1860.test.ts` for bigint factorial, Fraction and mixed numeric inputs, and `predicates-permutations-1663.test.ts` for duplicate removal, first-occurrence order, structural equality and custom comparisons.

### #3120 · Control systems

**Keep models, conversions and controller design in functions.** The runtime conversion in `functions/src/control/conversions.ts` uses `cont2discrete` and the matrix row adapter `nativeMatrixRows` (#3102). In `control/types.ts`, `StateSpace` and `DiscretizeMethod` are type-only signal imports. Route all three signal names through the shared implementation under #3101, keeping type imports erased. The dependency runs from functions to signal. Signal must have no dependency back on the host. Keep `care` and `dare` with the numerical solvers (#3107), called by `control/design.ts`. Preserve model constructors and conversion signatures.

Under `functions/tests/control/parity-1665/`, `models-conversions.test.ts` compares state-space discretization and metadata with SciPy fixtures. `design.test.ts` exercises continuous `lqr` and discrete `dlqr` with cross-terms and compares Kalman designs against the corresponding Riccati equations.

### #3121 · Graph algorithms

**Keep algorithms and result adapters in functions.** In `functions/src/graph/parity-1660/automorphisms.ts`, `permutationCycles` executes at runtime while `PermutationGroup`, `Graph`, `GraphInput` and search options are types. Graph construction still uses `asGraphObject`. The PageRank dependency in `graph-measures.ts` and the ML consumer of `graph/vertex-results.ts` make a separate adapter package premature. Keep the graph barrel and its result shapes intact.

In `graph/assignment.ts`, seeded quadratic assignment takes `createRng` from statistics (#3110). `functions/tests/graph/assignment-1637/assignment-1637.test.ts` pins the shuffled randomized seed-3 objective to 28. For a direct reproducibility check, compare both the objective and permutation across two calls with that seed. Separately, CAS calls `linearSumAssignment(sigma, { maximize: true })` and consumes `colInd` in row order. Preserve the `rowInd`, `colInd`, `cost` result and exercise the rectangular, forbidden-pair and DAE cases.

### #3122 · Computer algebra

**Keep the symbolic engine and its adapters in functions.** An engine-only split would need a clear interface for expression trees and derivative callbacks. Keep `functions/src/cas/dae-systems/index-reduction.ts` with the graph assignment integration (#3121). The adapter in `cas/control-symbolic/exact-linearization.ts` constructs `StateSpaceModel` at runtime and consumes `ControlComplexInput` as a type. Keep these bindings beside the control host (#3120). If symbolic primitives gain an independent consumer, leave both adapters above the engine so the engine never imports functions.

Retain the explicit `hessian` export from `./cas/index.js` in `functions/src/index.ts`. The symbolic operator in `cas/vector-fields/symbolic-operators.ts` can still delegate numerical differentiation to its typed adapter. Run `functions/tests/cas/dae-systems/dae-1623.test.ts` for index reduction, already ordinary systems, contradictory equations and consistent initial conditions. Verify both symbolic and numerical Hessian calls through the root.

### #3123 · PDE meshes and solvers

**Keep PDE geometry, assembly and solvers together in functions.** In `functions/src/pde/pde-core/linear-solver.ts`, direct solves and automatic solves up to 260 unknowns use `solvePivoted`. The iterative path tries preconditioned CG on symmetric matrices with positive diagonal, then BiCGSTAB when necessary. Failed iteration can fall back to dense elimination up to 700 unknowns. Preserve these conditions and solver options.

The pivoted helper is shared through #3101. CG and BiCGSTAB come from `numeric/matrix-numerics/krylov.ts`. `pde-geometry/revolve.ts` needs 32-point quadrature from `numeric/quadrature/gauss-nodes.ts`. The PDE validation layer uses `assertFiniteNumber` and `assertPositiveInt` from shared validation. Extraction would need independent access to those interfaces without a return dependency on functions.

Under `functions/tests/pde/parity-1668/`, `pde-fem-2d-3d.test.ts` checks linear and quadratic fields on P1 and P2 meshes, the 3-D harmonic field on tetrahedra and the unit-cube eigenvalue. Pair `pde-geometry-mesh.test.ts` area fixtures with `pde-edge-cases.test.ts` for invalid arguments, nonfinite data and mesh-region inputs.

### #3124 · Special functions

**Keep dependent wrappers in functions and preserve existing lower-level owners.** The four exports `erfcx`, `erfinv`, `erfcinv` and `dawson` in `functions/src/special/integrals-and-elliptic/erfinv-erfcx-dawson.ts` belong to statistics. Keep their forwarding paths. The local spherical Bessel implementation in `special/bessel/spherical-bessel.ts` calls typed `besselJ` and `besselY`. The zeta implementation in `special/gamma-zeta/zeta.ts` uses the scalar `sinPiScalar` and `cosPiScalar` bridge. Keep these callers with typed and WASM dispatch until a shared caller can use the same scalar routines without a dependency on functions.

Under `functions/tests/special/`, check low-order closed forms, Miller recurrence and the Wronskian in `bessel/spherical-bessel.test.ts`. Run the negative arguments of `wave-and-other/special-accuracy.test.ts`, including −0.5, against the mpmath values with acceleration unavailable. Repeat with acceleration enabled to check agreement. The numerical fixtures alone do not establish dispatch coverage.

### #3125 · Image processing

**Keep image operators and their public signatures in functions.** Share computational primitives with signal through #3101. The internal signal barrel provides `fftExactFloat64` for `image/img-core/fft-nd.ts` and edge tapering, `getWaveletFilters` for `image/img-transform/wavelet-2d.ts`, and `interp1` plus the `Interp1Method` type for Radon backprojection. These are internal interfaces. Keep the image-specific shape handling and filter conventions with the operators. Camera and model dependencies remain a separate decision in #2980.

Under `functions/tests/image/`, `parity-1671/kernels-and-deconv.test.ts` compares Wiener deconvolution with NumPy. `parity-1674/transform-edges.test.ts` checks the DCT round trip, disc reconstruction and rejection of an invalid interpolation option. `parity-1675/mathcad-edges.test.ts` checks Haar energy. Before moving backprojection, add explicit comparisons for nearest, PCHIP, cubic and spline interpolation alongside the default linear path.

### #3126 · Algebra factories

**Keep the existing factories in functions and separate their scope from #3050.** In `functions/src/algebra/`, `decomposition/lup.ts` and `decomposition/slu.ts` bind numeric decompositions. The sparse helpers in `sparse/csSpsolve.ts` and the solver factories in `solver/lusolve.ts` rely on the matrix and typed factory conventions. `symbolic/symbolicEqual.ts` uses the exact polynomial identity adapter, while `symbolic/rationalize/factory.ts` calls typed expansion and polynomial conversion. Keep these higher-level bindings in functions even if reusable numeric kernels later move to matrix.

The proposed Laurent arithmetic, presented groups and integer modules of #3050 can reuse existing APIs. If that package imports functions, functions must not re-export it. Preserve the existing `qr` and `symbolicEqual` exports. Under `functions/tests/algebra/`, `decomposition/bigint-qr-1875.test.ts` reconstructs a sparse input above binary64 precision. `symbolic/simplify-rationalize/symbolic-equal-exact-1178.test.ts` exercises exact polynomial identities and cancellation involving irrationals.

### #3127 · Finance and actuarial methods

**Keep finance in functions.** This domain could stand alone technically. Its only external imports are `NumericError` and `erfcScalar`, accessible through the declared `./internal` and `./special` exports in `core/package.json`. The small cohesive surface has no demonstrated separate distribution requirement to justify another release and support cycle. Revisit if a standalone consumer requires it. Keep `functions/src/index.ts` forwarding `finance/index.ts` so that `BondSpec`, `BondMetrics`, `DerivativeInstrument` and related types travel with their constructors.

Under `functions/tests/finance/`, `tvm-cashflows.test.ts` checks the root found by `irr` by substituting it into `npv` and comparing with mpmath. `wolfram-instruments.test.ts` covers ACT/ACT and 30/360 conventions, European prices and Greeks, American exercise and implied volatility.

### #3128 · Regression and clustering

**Keep regression and spatial adapters in functions.** Statistics is already a good home for the analysis primitives used by `functions/src/ml/ols.ts`. Moving all regression there would pull in `typed/numeric.ts` through logistic regression’s `linsolve`. Likewise, `ml/dbscan-knn.ts` uses `graph/vertex-results.ts` for DBSCAN and the matrix row adapter for inputs. Those reverse imports would undo #2898. A separate ML package would need the same dependencies untangled and has no additional independent consumer established here. Reconsider when both linear solving and result conversion are available below functions.

Keep `rankNearest` owned by `geometry/internal` and forwarded by `ml/dbscan-knn.ts`. Preserve the public `ml/index.ts` names. Under `functions/tests/ml/`, `spatial-matrices-1873.test.ts` checks neighbor-index orientation, row-wise class predictions and sparse numeric targets. `regression-matrices-1873.test.ts` checks dense designs, row and column response vectors and prediction from logistic models.

## Verification

Run `node tools/test/check-runtime-deps.mjs` to verify the workspace manifests.
The table below tracks cycles between source files in the repository graph.
Check it with `repo-tools check . --docs=docs/Architecture` and compare the
statistics from `repo-tools map . --out=<tmp>` when a count changes.

| Claim                | Value | Source                  |
| -------------------- | ----- | ----------------------- |
| runtimeCircularDeps  | 1     | `dependency-graph.json` |
| typeOnlyCircularDeps | 2     | `dependency-graph.json` |
