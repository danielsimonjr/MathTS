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

## Repository reports

Start with the [compact summary](repo-tools/dependency-summary.compact.json).
Use the [inventory](repo-tools/FILE_INVENTORY.md) to find the area and disposition of a file.
The [graph](repo-tools/DEPENDENCY_GRAPH.md) records imports from the TypeScript and JavaScript census.
The graph groups files into `src`, `tests`, `tools`, `config`, `examples` and `docs`.
The [workspace list](../../package.json) defines packages independently.
The [Workbench build](../../workbench/build.mjs) names its `.mts` entries, which the repository inventory omits.

| Question                               | Report                                                     |
| -------------------------------------- | ---------------------------------------------------------- |
| Which files form a layer?              | [Dependency layers](repo-tools/dependency-layers.json)     |
| Which names does a package expose?     | [Export surfaces](repo-tools/package-export-surfaces.json) |
| Which tests import a file?             | [Test imports](repo-tools/TEST_COVERAGE.md)                |
| Which names have several definitions?  | [Duplicate symbols](repo-tools/duplicate-symbols.md)       |
| Which exports need an importer review? | [Unused analysis](repo-tools/unused-analysis.md)           |

The [regeneration guide](../README.md#architecture-reports) distinguishes these reports from the local MathTS graph.

## Packages

Each directory below has a package manifest. The package name uses the `@danielsimonjr/mathts-` prefix.

| Package                                | Directory         | Description                                                                      |
| -------------------------------------- | ----------------- | -------------------------------------------------------------------------------- |
| `@danielsimonjr/mathts-typed-function` | `typed-function/` | Typed dispatch, conversions, guards and the vendored dispatcher                  |
| `@danielsimonjr/mathts-gpu`            | `gpu/`            | Shared WebGPU device, buffer pool and shader manager                             |
| `@danielsimonjr/mathts-wasm`           | `assembly/`       | WASM backend (AssemblyScript), the sole WASM toolchain                           |
| `@danielsimonjr/mathts-core`           | `core/`           | Types, dispatch bindings, factory substrate, seeded RNG                          |
| `@danielsimonjr/mathts-matrix`         | `matrix/`         | DenseMatrix, SparseMatrix, backends                                              |
| `@danielsimonjr/mathts-tensor`         | `tensor/`         | Rank-N Float64Array-backed dense Tensor (einsum/contraction)                     |
| `@danielsimonjr/mathts-autograd`       | `autograd/`       | Forward + reverse-mode automatic differentiation over Tensor                     |
| `@danielsimonjr/mathts-arithmetic`     | `arithmetic/`     | Typed arithmetic and factories                                                   |
| `@danielsimonjr/mathts-trigonometry`   | `trigonometry/`   | Typed trigonometry and factories                                                 |
| `@danielsimonjr/mathts-topology`       | `topology/`       | Finite complexes, homology and persistence                                       |
| `@danielsimonjr/mathts-lie`            | `lie/`            | Root systems and exact Lie characters                                            |
| `@danielsimonjr/mathts-knots`          | `knots/`          | Oriented diagrams and link polynomials                                           |
| `@danielsimonjr/mathts-fusion`         | `fusion/`         | Fusion rings, modular data and invariants                                        |
| `@danielsimonjr/mathts-algebra`        | `algebra/`        | Polynomials, tableaux, posets, groups, modules and diagram algebras              |
| `@danielsimonjr/mathts-geometry`       | `geometry/`       | Distances, hulls, triangulations, intersections, spatial transforms              |
| `@danielsimonjr/mathts-functions`      | `functions/`      | Math functions via typed dispatch                                                |
| `@danielsimonjr/mathts-parallel`       | `parallel/`       | ComputePool, WebWorker operations, `MathWorkerPool` (in `src/workerpool/`)       |
| `@danielsimonjr/mathts-expression`     | `expression/`     | Parser, AST, compiler and evaluator                                              |
| `@danielsimonjr/mathts-plot`           | `plot/`           | Headless SVG 2D/3D plotting for MathTS                                           |
| `@danielsimonjr/mathts-workbook`       | `workbook/`       | .mtsw notebook runtime + CLI                                                     |
| `@danielsimonjr/mathts-compat`         | `compat/`         | Thin mathjs compatibility shim that delegates to the native packages             |
| `@danielsimonjr/mathts-statistics`     | `statistics/`     | Statistics, probability, distributions, inference and regression                 |
| `@danielsimonjr/mathts-numbers`        | `numbers/`        | Complex, Fraction, BigNumber; owns the decimal power and trig kernels for compat |
| `@danielsimonjr/mathts-linalg`         | `linalg/`         | Focused re-export of matrix decompositions                                       |
| `@danielsimonjr/mathts-signal`         | `signal/`         | Signal processing, transforms and filters                                        |
| `@danielsimonjr/mathts-image`          | `image/`          | Image filtering, transforms, morphology and feature measurements                 |
| `@danielsimonjr/mathts-lean`           | `lean/`           | [Optional Lean integration](lean.md), private workspace                          |
| `@danielsimonjr/mathts-units`          | `units/`          | Focused re-export of the core unit system                                        |
| `@danielsimonjr/mathts-parser`         | `parser/`         | Focused re-export of the expression parser                                       |
| `@danielsimonjr/mathts-ast`            | `ast/`            | Focused re-export of the AST node constructors                                   |
| `@danielsimonjr/mathts-evaluator`      | `evaluator/`      | Focused re-export of compile and evaluate                                        |
| `@danielsimonjr/mathts-cas`            | `cas/`            | Symbolic algebra through the functions host                                      |
| `@danielsimonjr/mathts-workbench`      | `workbench/`      | Desktop host, document model, rendering and export                               |

Versions are not listed here. Each package's `package.json` gives its version.
The workbook package reads YAML. Workbench uses SciEngJS, FourJS and Lucide. See the [Workbench manifest](../../workbench/package.json).

## Single Active Code Graph

MathTS is **one active code graph**. Package roots and internal entry points supply the
graph roots. Run `bun run docs:deps` for current reachability counts.
The mathjs-derived factories are wired into the graph via
`functions/src/factories/index.ts`. Highlights:

- **Numeric types** include `Complex`, `Fraction` and `BigNumber`.
- **`@danielsimonjr/mathts-functions`**: the typed-dispatch source dir (`functions/src/typed/`) includes `factorization/`. Its barrels re-export arithmetic, trigonometry, geometry, image, signal and statistics. Local modules span special, algebra, CAS, numeric/optimization, bitwise, relational, and set domains.
- **mathjs factory layer**: the mathjs-derived factory functions are wired into the graph via `functions/src/factories/index.ts` (reachable from `functions/src/index.ts`).
- **Matrix system** uses a synchronous hook for dense multiplication. See [backend selection](DATAFLOW.md#2-matrix-backend-selection-flow).
- **Parallel execution** uses `ComputePool` and operation-specific thresholds.
- **WASM** binary exports appear in `wasm-pairing.md` after `bun run docs:deps`.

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

The AssemblyScript backend compiles `assembly/src/` to a single `mathts-as.wasm` binary,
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
| Parallel   | Active      | ComputePool, worker operations and per-operation thresholds                                                                                                                                                                                     |
| Workbook   | Active      | YAML parser, dependency graph and execution reports                                                                                                                                                                                             |
| Expression | Active      | Parser, compiler, evaluator and sandbox                                                                                                                                                                                                         |
| Compat     | Active      | mathjs-compatible shims wired to real implementations                                                                                                                                                                                           |
| Assembly   | **Primary** | AssemblyScript SIMD matrix multiply and functions kernels                                                                                                                                                                                       |

## Integration Status

`functions/src/index.ts` exposes the factory layer through `functions/src/factories/index.ts`.

### Bridges in Place

- **Type bridge** (`registerNativeTypes()`): Adds mathjs duck-typing markers to native Complex/Fraction/BigNumber, enabling the activated factory functions to recognize native types
- **Factory bridge** (`initTypeBridge()`): Connects native `mathTyped` dispatch with the activated factory `createTyped` instance

### Known Integration Edges

Some factory subsystems still carry integration seams from the porting era:

- **Matrix interface**: native DenseMatrix (Float64Array) vs. some factory expectations (nested Array with `._data`)
- **Auxiliary subsystems**: Unit, Index, Range, Chain, ResultSet, Help are used by a subset of factories
- **Dispatch instances**: native `mathTyped` and the factory `createTyped` instance are bridged rather than unified

## Verification

Run `bun run tools:deps` to update the [repository reports](repo-tools/).
Run `repo-tools check . --docs=docs/Architecture` to verify the table against a fresh graph.

| Claim                | Value | Source                                               |
| -------------------- | ----- | ---------------------------------------------------- |
| totalModules         | 6     | [Repository graph](repo-tools/dependency-graph.json) |
| runtimeCircularDeps  | 1     | [Repository graph](repo-tools/dependency-graph.json) |
| typeOnlyCircularDeps | 2     | [Repository graph](repo-tools/dependency-graph.json) |
