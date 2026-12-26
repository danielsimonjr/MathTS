# MathTS Project Overview

## What is MathTS?

MathTS is a ground-up TypeScript rewrite of [math.js](https://mathjs.org),
designed for modern JavaScript runtimes with native support for WebAssembly
(WASM), WebGPU compute shaders, and Web Workers for parallel computation.
It maintains API compatibility with math.js through a dedicated compatibility layer.

## Design Goals

- **Type Safety**: Full TypeScript with strict mode, leveraging the type system for correctness
- **Performance**: JS/WASM via `BackendManager` (per-op size thresholds); GPU opt-in (`enableGpu()` / explicit `gpuMatmul`)
- **Compatibility**: Drop-in replacement for math.js via `@danielsimonjr/mathts-compat`
- **Modularity**: Tree-shakeable ESM packages -- use only what you need
- **Parallelism**: First-class Web Worker support for large-scale computation

## Key Metrics

The figures below come from `docs/Architecture/dependency-graph.json` (`statistics`). They cover the `src/` tree of every workspace package. Regenerate them with `bun run docs:deps`.

The active graph starts at the workspace build entries.

| Metric                       | Value                                                           |
| ---------------------------- | --------------------------------------------------------------- |
| TypeScript Files             | 3,440 (0 unused)                                                |
| Lines of Code                | 1,017,888                                                       |
| Total Exports                | 41,138 (25,069 re-exports)                                      |
| Modules                      | 192                                                             |
| Circular Dependencies        | 1 runtime (1 type-only)                                         |
| Classes / Interfaces / Funcs | 310 / 4,088 / 13,481 (501 type guards, 3,280 constants, 1 enum) |

`repo-tools map` counts type-only cycles differently and reports 1 runtime and
2 type-only circular dependencies. The Verification table at the end of this
file uses the `repo-tools` figures.

## Packages

The monorepo has **31 workspace packages**, all under the
`@danielsimonjr/mathts-*` scope. AssemblyScript (`assembly/`) is the sole WASM
toolchain. The Active Files column counts the `src/` files of each package, per
`dependency-graph.json` (3,440 `src/` files in total); regenerate with
`bun run docs:deps`.

| Package                                | Directory         | Description                                                                      | Active Files |
| -------------------------------------- | ----------------- | -------------------------------------------------------------------------------- | ------------ |
| `@danielsimonjr/mathts-typed-function` | `typed-function/` | Typed dispatch, conversions, guards and the vendored dispatcher                  | 7            |
| `@danielsimonjr/mathts-gpu`            | `gpu/`            | Shared WebGPU device, buffer pool and shader manager                             | 23           |
| `@danielsimonjr/mathts-wasm`           | `assembly/`       | WASM backend (AssemblyScript), the sole WASM toolchain                           | 38           |
| `@danielsimonjr/mathts-core`           | `core/`           | Types, dispatch bindings, factory substrate, seeded RNG                          | 209          |
| `@danielsimonjr/mathts-matrix`         | `matrix/`         | DenseMatrix, SparseMatrix, backends                                              | 207          |
| `@danielsimonjr/mathts-tensor`         | `tensor/`         | Rank-N Float64Array-backed dense Tensor (einsum/contraction)                     | 40           |
| `@danielsimonjr/mathts-autograd`       | `autograd/`       | Forward + reverse-mode automatic differentiation over Tensor                     | 14           |
| `@danielsimonjr/mathts-arithmetic`     | `arithmetic/`     | Typed arithmetic and factories                                                   | 83           |
| `@danielsimonjr/mathts-trigonometry`   | `trigonometry/`   | Typed trigonometry and factories                                                 | 38           |
| `@danielsimonjr/mathts-topology`       | `topology/`       | Finite complexes, homology and persistence                                       | 10           |
| `@danielsimonjr/mathts-lie`            | `lie/`            | Root systems and exact Lie characters                                            | 5            |
| `@danielsimonjr/mathts-knots`          | `knots/`          | Oriented diagrams and link polynomials                                           | 13           |
| `@danielsimonjr/mathts-fusion`         | `fusion/`         | Fusion rings, modular data and invariants                                        | 5            |
| `@danielsimonjr/mathts-algebra`        | `algebra/`        | Polynomials, tableaux, posets, groups, modules and diagram algebras              | 9            |
| `@danielsimonjr/mathts-geometry`       | `geometry/`       | Distances, hulls, triangulations, intersections, spatial transforms              | 107          |
| `@danielsimonjr/mathts-functions`      | `functions/`      | Math functions via typed dispatch                                                | 1166         |
| `@danielsimonjr/mathts-parallel`       | `parallel/`       | ComputePool, WebWorker operations, `MathWorkerPool` (in `src/workerpool/`)       | 36           |
| `@danielsimonjr/mathts-expression`     | `expression/`     | Parser, AST, compiler and evaluator                                              | 519          |
| `@danielsimonjr/mathts-plot`           | `plot/`           | Headless SVG 2D/3D plotting for MathTS                                           | 26           |
| `@danielsimonjr/mathts-workbook`       | `workbook/`       | .mtsw notebook runtime + CLI                                                     | 43           |
| `@danielsimonjr/mathts-compat`         | `compat/`         | Thin mathjs compatibility shim that delegates to the native packages             | 182          |
| `@danielsimonjr/mathts-statistics`     | `statistics/`     | Statistics, probability, distributions, inference and regression                 | 433          |
| `@danielsimonjr/mathts-numbers`        | `numbers/`        | Complex, Fraction, BigNumber; owns the decimal power and trig kernels for compat | 5            |
| `@danielsimonjr/mathts-linalg`         | `linalg/`         | Focused re-export of matrix decompositions                                       | 1            |
| `@danielsimonjr/mathts-signal`         | `signal/`         | Signal processing, transforms and filters                                        | 172          |
| `@danielsimonjr/mathts-image`          | `image/`          | Image filtering, transforms, morphology and feature measurements                 | 85           |
| `@danielsimonjr/mathts-lean`           | `lean/`           | [Optional Lean integration](lean.md), private workspace                          | 4            |
| `@danielsimonjr/mathts-units`          | `units/`          | Focused re-export of the core unit system                                        | 4            |
| `@danielsimonjr/mathts-parser`         | `parser/`         | Focused re-export of the expression parser                                       | 1            |
| `@danielsimonjr/mathts-ast`            | `ast/`            | Focused re-export of the AST node constructors                                   | 1            |
| `@danielsimonjr/mathts-evaluator`      | `evaluator/`      | Focused re-export of compile and evaluate                                        | 1            |

Versions are not listed here. Each package's `package.json` gives its version.
The published packages' only third-party runtime dependency is `yaml` (`workbook`); `@webgpu/types` is a peer of `gpu` and `matrix`; dev tooling is intentionally external.

## Single Active Code Graph

MathTS is **one active code graph**. Package roots and internal entry points supply the
graph roots. Run `bun run docs:deps` for current reachability counts.
The mathjs-derived factories are wired into the graph via
`functions/src/factories/index.ts`. Highlights:

- **3 numeric types**: Complex (83 methods), Fraction (61 methods), BigNumber (96 methods including 22 math functions)
- **`@danielsimonjr/mathts-functions`**: the typed-dispatch source dir (`functions/src/typed/`) includes `factorization/`. Its barrels re-export arithmetic, trigonometry, geometry, image, signal and statistics. Local modules span special, algebra, CAS, numeric/optimization, bitwise, relational, and set domains.
- **mathjs factory layer**: the mathjs-derived factory functions are wired into the graph via `functions/src/factories/index.ts` (reachable from `functions/src/index.ts`).
- **Matrix system**: DenseMatrix / SparseMatrix methods and public `lu`/`qr`/`cholesky` stay JS; WASM GEMM is `backendManager` (GPU is opt-in, not registered)
- **Parallel**: ComputePool with 40+ parallel operations
- **WASM**: see `wasm-pairing.md` › _WASM binary exports_ (generated by `bun run docs:deps`, not committed) for function and total export counts (315 / 327 at last regen)

### ScalarNode toolkit, batch compile, and Pareto front (Sprint 1R)

- **`expression/src/scalar-tree/scalar-structure.ts`**: `forEachScalar`, `mapScalar`, `scalarSize`, `scalarDepth`, `scalarComplexity`, `scalarSymbols`, `scalarCanonical`, `scalarCanonicalKey`, `scalarEquals`, and `ScalarComplexityWeights` — canonical keys (`+`/`*` flattening; `a-b` → `a+(-1)*b`; `a/b` → `a*b^-1`; no constant-fold of `^`).
- **`functions/src/scalar/scalar-compile.ts`**: `compileScalar` builds a register tape over column `Float64Array`s with a per-row `valid` mask; `compileScalarGradient` reuses that tape with one forward lane per fitted parameter for exact ∂f/∂param batch values; no `eval` / `new Function`; does not load WASM.
- **`functions/src/scalar/fit-scalar.ts`**: `fitScalarParameters` fits `ScalarNode` parameters to columnar data via `levenbergMarquardt`, `bfgs`, or `nelderMead`, using `compileScalarGradient` for residuals and (for `l2`) standard errors from \((J^\top J)^{-1}\sigma^2\); does not load WASM.
- **`functions/src/scalar/scalar-node-bridge.ts`**: `scalarToNode`, `nodeToScalar`, `simplifyScalar`, and `scalarToTex` convert between `ScalarNode` and wired expression nodes via the factory `ConstantNode` / `SymbolNode` / `OperatorNode` / `FunctionNode` classes and `simplify` / `Node.toTex` (no formula string).
- **`functions/src/scalar/pareto-front.ts`**: `paretoFront`, `scoreFront`, `selectFrontModel` (not `paretoDist`).
- **`functions/src/scalar/numeric-equivalence.ts`**: `numericallyEquivalent` samples with `SeededRng.next`, evaluates both trees via `compileScalar`, compares with core `nearlyEqual`; a `consistent` verdict is evidence, not proof.

### Beyond the mathjs API surface

Native typed exports go well beyond the mathjs API. The `functions` package adds
descriptive statistics, a distribution CDF/PDF/quantile surface,
hypothesis tests, structured-matrix/decomposition helpers, digital-filter
design, geometry/quaternions, optimizers, clustering, and symbolic integration.
Categories (examples, not exhaustive):

| Category               | Examples                                                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Special functions      | `erfc`, `beta`, `gammainc`, `digamma`, `besselJ0/1/Y0/Y1`, Legendre, Chebyshev, Laguerre, zeta                                       |
| Distributions          | `normalPDF/CDF`, `poissonPMF`, `binomialPMF`, quantiles, plus distribution objects (`normalDist`, `betaDist`, …) with pdf/cdf/sample |
| Integration & interp   | `trapz`, `simpson`, `gaussQuad`, `romberg`, `cubicSpline`, `pchipInterp`, `polyFit`, `rbfInterpolate`                                |
| Combinatorics          | `fibonacci`, `lucas`, `doubleFactorial`, `subfactorial`, `partition`, Stirling/Bell numbers                                          |
| Geometry & quaternions | `cross3D`, `triangleArea`, `polygonArea`, `convexHull`, `rotateVector2D/3D`, Bezier, splines, Voronoi                                |
| Signal                 | `parallelFFT/IFFT`, convolution, correlation, `groupDelay`, `unwrapPhase`, STFT, window functions, filter design                     |
| Algebra & CAS          | `polyval`, `factor`, `expand`, `integrate`, `limit`, `jacobian`, `taylor`, `solve`, `groebnerBasis`                                  |
| Graph theory           | `adjacencyMatrix`, `shortestPath`, `minimumSpanningTree`, `connectedComponents`, `topologicalSort`                                   |
| Hypothesis tests       | `studentTTest`, `chiSquareTest`, `anova`, `kolmogorovSmirnovTest`, `mannWhitneyTest`, `shapiroWilkTest`, `PCA`                       |
| Numerical / optimizers | `findRoot`, `linsolve`, `minimize`, `maximize`, `leastSquares`, `nintegrate`                                                         |

> Exact per-category counts move with each release — see the generated
> `dependency-graph.json` for the authoritative export list.

## Computation Backends

MathTS has JS and WASM matrix backends via `BackendManager`, plus separate opt-in
WebGPU paths in `@danielsimonjr/mathts-functions` / `@danielsimonjr/mathts-gpu`:

| Backend             | Source                                   | Status                | Description                                                                                                                                 |
| ------------------- | ---------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| JavaScript          | `matrix/src/backends/JSBackend.ts`       | Always available      | Pure TypeScript fallback                                                                                                                    |
| AssemblyScript WASM | `assembly/`                              | **Sole WASM backend** | counts in `wasm-pairing.md` (generated); SIMD where measured                                                                                |
| WebGPU (opt-in)     | `gpu/src/`, `functions/src/gpu-kernels/` | Per-kernel f32 gates  | Fused ops: `enableGpu()` + `GPU_MIN_ELEMENTS` (65,536); GPU FFT: 262,144; explicit `gpuMatmul` without `enableGpu()` — not `BackendManager` |

The AssemblyScript backend compiles `assembly/src/` (27 `.ts` sources per
`wasm-pairing.md`) to a single `mathts-as.wasm` binary,
bundled into both `matrix/dist/wasm/` and `functions/dist/wasm/`. There is no
backend-selection step — AssemblyScript is the sole WASM toolchain.

`matrix/src/backends/wasm/WASMBackend.ts` is the sole WASM matrix backend and handles
automatic JS-vs-WASM selection based on per-operation size thresholds.
The backend loads `mathts-as.wasm` directly and uses the AssemblyScript managed allocator.

## Technology Stack

| Component   | Technology                   |
| ----------- | ---------------------------- |
| Language    | TypeScript (strict, ES2022)  |
| Modules     | ESM-only                     |
| Build       | tsdown + Turborepo           |
| Test        | Vitest                       |
| WASM        | AssemblyScript (`assembly/`) |
| GPU         | WebGPU compute shaders       |
| Parallelism | Web Workers (worker_threads) |
| Notebooks   | YAML-based .mtsw format      |

## Quick Start

```typescript
// Direct imports (tree-shakeable)
import { add, multiply } from '@danielsimonjr/mathts-functions';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { Complex, Fraction, BigNumber } from '@danielsimonjr/mathts-core';

// mathjs-compatible API
import { create, all } from '@danielsimonjr/mathts-compat';
const math = create(all);
math.add(1, 2);
```

## Current Status

| Package    | Status      | Notes                                                                                                                                                                                                                                           |
| ---------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Core       | Stable      | Types with full method sets, factory, typed dispatch                                                                                                                                                                                            |
| Matrix     | Stable      | Dense/Sparse; `BackendManager` registers JS + WASM only (`register-backends.ts`); GPU via explicit opt-in paths                                                                                                                                 |
| Tensor     | Active      | Rank-N Float64Array-backed dense Tensor with einsum/contraction                                                                                                                                                                                 |
| Autograd   | Active      | Forward + reverse-mode automatic differentiation over Tensor                                                                                                                                                                                    |
| Functions  | Active      | typed dispatch (`typed/`) plus the mathjs factory layer, all in one live graph (arithmetic, trig, stats, signal, special, distributions, combinatorics, geometry, algebra, CAS, graph theory, hypothesis tests, numerical/optimizers, and more) |
| Parallel   | Active      | ComputePool, 57 named operations (`OpName`), 7 threshold categories                                                                                                                                                                             |
| Workbook   | Active      | YAML parsing, dep graphs, executor; `executeCode()` evaluates cells via `evaluate()` from functions                                                                                                                                             |
| Expression | Active      | Parser (15 node classes), compiler, and evaluator fully functional; sandbox-hardened                                                                                                                                                            |
| Compat     | Active      | mathjs-compatible shims wired to real implementations                                                                                                                                                                                           |
| Assembly   | **Primary** | Sole WASM backend — export counts in `wasm-pairing.md` (generated); `matrix` SIMD matmul via `backendManager` (public `DenseMatrix.multiply` / `lu`/`qr`/`cholesky` stay JS); `functions` kernels (AS → JS dispatch)                            |

## Integration Status

The mathjs-derived factory layer is wired into the graph via
`functions/src/factories/index.ts` (reachable from `functions/src/index.ts`). The
codebase is one active graph of 1,166 files (0 unused).

### Bridges in Place

- **Type bridge** (`registerNativeTypes()`): Adds mathjs duck-typing markers to native Complex/Fraction/BigNumber, enabling the activated factory functions to recognize native types
- **Factory bridge** (`initTypeBridge()`): Connects native `mathTyped` dispatch with the activated factory `createTyped` instance

### Known Integration Edges

Some factory subsystems still carry integration seams from the porting era:

- **Matrix interface**: native DenseMatrix (Float64Array) vs. some factory expectations (nested Array with `._data`)
- **Auxiliary subsystems**: Unit, Index, Range, Chain, ResultSet, Help are used by a subset of factories
- **Dispatch instances**: native `mathTyped` and the factory `createTyped` instance are bridged rather than unified

## Verification

`repo-tools map` generates these values.
Regenerate: `repo-tools map . --out=<dir>` · Check: `repo-tools check . --docs=docs/Architecture`

> **No table here claims a file, export, line or reachability count.** The tables give
> structure and cycle counts only. The generated `FILE_INVENTORY.md` and `unused-analysis.md`
> give the file, export and reachability figures: run `bun run docs:deps` to produce them.
> The repository does not commit them, and the gate does not check them.

| Claim                | Value | Source                                                                                                       |
| -------------------- | ----- | ------------------------------------------------------------------------------------------------------------ |
| totalModules         | 6     | `repo-tools map . --out=<tmp>`, `statistics` of its dependency-graph.json; `repo-tools check` fails on drift |
| runtimeCircularDeps  | 1     | `repo-tools map . --out=<tmp>`, `statistics` of its dependency-graph.json; `repo-tools check` fails on drift |
| typeOnlyCircularDeps | 2     | `repo-tools map . --out=<tmp>`, `statistics` of its dependency-graph.json; `repo-tools check` fails on drift |
