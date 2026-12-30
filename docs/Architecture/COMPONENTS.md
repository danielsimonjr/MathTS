# MathTS — Component Reference

The [workspace guide](OVERVIEW.md#packages) lists package names and directories.
Use the [repository graph](repo-tools/DEPENDENCY_GRAPH.md) for imports and the [design guide](ARCHITECTURE.md) for the build.
The [source inventory](repo-tools/FILE_INVENTORY.md) also covers tests and tools.

## Table of Contents

1. [Overview](#overview)
2. [Foundation Components](#foundation-components)
3. [Core Component](#core-component)
4. [Numeric & Linear-Algebra Components](#numeric--linear-algebra-components)
5. [Compute Components](#compute-components)
6. [Function Component](#function-component)
7. [Expression & Notebook Components](#expression--notebook-components)
8. [Compatibility & Visualization Components](#compatibility--visualization-components)
9. [Arithmetic, Trigonometry, Geometry, Statistics and Numbers](#arithmetic)
10. [Focused Re-export Packages](#focused-re-export-packages)
11. [Component Dependencies](#component-dependencies)

---

## Overview

MathTS is layered: forked foundations at the bottom, a numeric `core`, accelerated numeric/compute packages
in the middle, the large `functions` and `expression` graphs above them, and application-facing packages
(`workbook`, `compat`, `plot`) at the top. Acceleration is a three-tier model — pure JS everywhere, an
AssemblyScript WASM backend where SIMD wins, and an experimental WebGPU tier — selected per operation.

| Role                                 | Components                                                                |
| ------------------------------------ | ------------------------------------------------------------------------- |
| Interactive documents                | `workbench`, `workbook`, `plot`                                           |
| Expressions and symbolic computation | `expression`, `functions`, `cas` and the private `lean` integration       |
| Domain libraries                     | `arithmetic`, `trigonometry`, `geometry`, `statistics`, `signal`, `image` |
| Discrete and exact mathematics       | `algebra`, `topology`, `lie`, `knots`, `fusion`                           |
| Numeric storage and execution        | `core`, `numbers`, `matrix`, `tensor`, `autograd`, `parallel`             |
| Shared runtime and acceleration      | `typed-function`, `gpu`, `assembly`                                       |
| Focused entries and compatibility    | `parser`, `ast`, `evaluator`, `units`, `linalg`, `compat`                 |

---

## Foundation Components

The bottom tier: two first-party forks of mathjs's runtime dependencies, plus the shared WebGPU foundation
and the AssemblyScript WASM source. These carry no math-domain logic — they are the machinery the numeric
packages build on.

### @danielsimonjr/mathts-typed-function (`typed-function/`)

**Purpose**: Forked runtime type-dispatch engine — the multiple-dispatch core behind every `mathTyped(...)`
registration.

```typescript
// The dispatch primitive: register a name with per-signature implementations,
// get back a single function that routes by runtime argument types.
typed(name, { 'number': ..., 'Complex': ..., 'BigNumber, number': ... })
```

The internal entry point provides `createTypedIntegration`, the typed signatures, conversion rules,
type registry and prototype registration. Core supplies its own constructors, guards and digit
counter in `core/src/typed.ts` and exports the configured `mathTyped` and `createMathTSTyped`.
This keeps typed-function independent of the numeric classes.

### @danielsimonjr/mathts-gpu (`gpu/`)

**Purpose**: Shared WebGPU foundation — device/adapter lifecycle, buffer pooling, capability detection, and a
generic shader compile/cache API. **No domain kernels** (those stay in `matrix`).

```typescript
export class GPUContext        // device/adapter lifecycle; getGpuDevice() caches one in-flight Promise
export class BufferPool        // GPU buffer allocation/reuse
export class ShaderManager     // generic WGSL compile · cache · pipeline

export function detectGPUCapabilities(): GPUCapabilities
export function getGlobalGPUContext(): GPUContext
export function hasWebGPU(): boolean
export function isGPUSuitableForMatrixOps(...): boolean
```

Extracted from `matrix` (Spec 1a of the WebGPU epic) so the foundation is reusable and `matrix` re-exports it
for back-compat.

### @danielsimonjr/mathts-wasm (`assembly/`)

**Purpose**: The AssemblyScript source for the **sole** WASM backend of the repo (`mathts-as.wasm`) — SIMD
`f64x2` matrix multiplication through `backendManager` and the [dense multiply hook](../../matrix/src/backends/register-backends.ts).
Direct callers can use `WASMBackend` for LU, QR, Cholesky, inverse and determinant calculations.
The `functions` package also uses special function and FFT kernels.

```
asc src/index.ts  →  mathts-as.wasm   (built by `bun run build:wasm`)
```

Compiled + type-checked by `asc`, not `tsc` (its `@inline`/`i32`/`f64`/`usize` source is eslint-excluded).
The JS-side loaders live in `functions`/`matrix`; the shared SHA-384 integrity + resolution logic lives in
`core/src/platform/wasm-loader.ts`. Package name `@danielsimonjr/mathts-wasm`.

Sprint 2R clone-merge G0–G5 keeps the wasm export names `array_min` / `matrix_min`,
`array_max` / `matrix_max`, `array_add` / `matrix_add` / `complex_array_add`,
`array_sub` / `matrix_sub` / `complex_array_sub`, `array_mul` / `matrix_mul_elementwise`,
and `array_div` / `matrix_div_elementwise`. Shared `@inline` helpers live in
`assembly/src/ops/f64-buffer.ts` (`f64Min` / `f64Max` / `f64Add` / `f64Sub` /
`f64Mul` / `f64Div`) and are not wasm exports. Element-wise length is the
`Float64Array` element count (interleaved complex add/sub is componentwise f64;
the helper does not double it). Empty min/max return NaN. Public `matrix` /
`functions` element-wise paths stay on JS (`WASMBackend.shouldUseWasm` is matmul-only).

---

## Core Component

### @danielsimonjr/mathts-core (`core/`)

**Purpose**: The foundation every other package builds on — numeric types, the typed-function integration, and
the factory/registry system. "All libraries build on core." Seeded streams:
`createSeededRng`, `mulberry32`, and `boxMuller` in `core/src/numeric/rng.ts`.

The core internal entries use ESM package self-references to share public numeric
constructors and scalar operations. The Unit factory and the internal entry receive
the same cached scalar dependencies. The development build preserves whitespace
and function names in all three entries.

```typescript
// Numeric types (with type guards + constants)
export class Complex        // bigint-free f64 complex
export class Fraction
export class BigNumber      // bigint-backed (NOT decimal.js: add/sub/lessThanOrEqual/equals/compareTo)
export class Dual           // forward-mode autodiff scalar
// Unit (dimensional analysis) lives here too, deeply integrated

// typed-function integration
export const mathTyped
export function createMathTSTyped(): MathTSTyped
export class TypeRegistry           // isNumber / isComplex / isMatrix / … guards

// Factory / registry
export class FunctionRegistry
export function createFactory(...)
export const registry
export const DEFAULT_CONFIG

// Error classes
export class MathError, ArgumentsError, IndexError, DimensionError, DomainError, NumericError, ParseError, DimensionMismatchError, UnitParseError

// Subpath: @danielsimonjr/mathts-core/factory-substrate — typed factory, configuration view,
// matrix algorithms, chain and unit factories, and BigNumber helpers.

// Subpath: @danielsimonjr/mathts-core/internal — cold shared utils (is/number/object/array/
// collection/map/string/customs/switch), WASM integrity + WasmModuleLoader, and shared types.
// NOT on the browser-safe `.` entry.
```

Hot-path type guards (`is.ts`) are deliberately kept **local** to each package (V8 won't inline across module
boundaries — a ~40% regression if consolidated); only cold utilities live in `core/internal`.

---

## Numeric & Linear-Algebra Components

### @danielsimonjr/mathts-matrix (`matrix/`)

**Purpose**: Dense & sparse matrices with `BackendManager` JS/WASM selection (GPU is not registered in `register-backends.ts`; use explicit GPU exports or `enableGpu()` fused paths).

```typescript
export abstract class Matrix
export class DenseMatrix          // Float64Array-backed
export class SparseMatrix         // CSR
export class BackendManager       // per-op JS/WASM selection
export class JSBackend            // pure TS, always available
export class WASMBackend          // AssemblyScript (manager SIMD matmul; decomp methods opt-in)
export class GPUBackend           // experimental WebGPU compute (re-exports the gpu foundation)
```

The separate `/internal` entry exposes the matrix and linear algebra factories in
`matrix/src/bridge/matrix-factories/`. The `ordering/` subdirectory holds comparison factories.
The `collection-ops/` subdirectory holds mapping, flattening, reshape and size factories.
The factories receive scalar operations through factory dependencies.
Both the standalone arithmetic package and the functions host use the same bridge classes,
sparse products and matrix input checks. The internal build imports native constructors and
solvers from the already built public entry.

Decompositions (`matrix/src/operations/*`) are the maintained, oracle-pinned primitives that the `functions`
factory layer routes to (the "prefer the accelerated primitive" pattern). Nested-array helpers `matMul` and
`transposeNestedArray` (`operations/common.ts`) are on the package barrel so `functions` can import them;
`matInv` stays internal to the package. `GPUBackend.add` / `matmul` / `transpose` share an internal
`runShader` helper (`backends/gpu/run-shader.ts`; not on the barrel). `GPUMatrixBackend.addAsync` /
`scaleAsync` / `multiplyAsync` share `gpuOrJs`; the sync `scale` path stays on JS. Schur and SVD share
`applyGivensCols` (`operations/qr/givens.ts`; not on the barrel). Depends on `core`, `parallel`, `gpu`.

### @danielsimonjr/mathts-tensor (`tensor/`)

**Purpose**: Rank-N dense tensor (Float64Array-backed) with NumPy-style shape/stride semantics.

```typescript
export class Tensor          // rank-N, broadcasting, reshape/transpose/reduce
export class Index           // multi-axis indexing
```

Depends on `core`, `matrix`. Bundled with `tsdown` before runtime, so it uses bare relative imports.

### @danielsimonjr/mathts-autograd (`autograd/`)

**Purpose**: Automatic differentiation over `Tensor` — forward-mode (dual numbers) and reverse-mode (tape).

```typescript
export class DualTensor      // forward-mode: value + directional derivative
export class Tape            // reverse-mode recording
export class TapedTensor     // reverse-mode leaf/intermediate
```

Depends on `core`, `tensor`. Forward-mode `Dual` rules are shared from `core` (`DUAL_UNARY_RULES`).
`TapedTensor.max` / `min` share one reverse-mode helper (`scatterArgExtrema`) with a strict
first-wins `better` comparator (`>` vs `<`); there is no `'max'|'min'` mode string.

---

## Compute Components

### @danielsimonjr/mathts-parallel (`parallel/`)

**Purpose**: WebWorker-backed parallel compute — chunking, thresholded dispatch, and elementwise/matmul
kernels. The middle tier of the acceleration model.

```typescript
export class ComputePool          // the pool `functions` parallel ops use (matmul/transpose/matvec/outer)
export class ThresholdDispatcher  // decides serial vs parallel by size
// Internal WorkerPool executes tasks and replaces workers that time out.
export const computePool          // shared instance

// worker kernels: parallelAdd/parallelCos/… + bitwise (bitAnd/bitOr/bitXor/leftShift/…) over Int32Array
export function chunkArray, calculateOptimalChunks, mergeFloat64Chunks, dispatch
```

The package depends on `core` and keeps worker management in `parallel/src/workerpool/`. The
`WorkerPool` timeout/replacement plumbing is a security invariant — do not remove it. Tensordot walks
`forEachMultiIndex` from `src/workerpool/` (no local `_forEachIndex`). `dot` / `distance` share `gatedBinary`
(`pairwiseDot` / `scaledDistance` sequential; worker methods parallel); `bitAnd` / `bitOr` / `bitXor`
share `bitwiseBinary`; shifts share `bitwiseShift` (scalar vs array split once). Each helper passes the
op name into `shouldParallelize` so per-op `'never'` entries govern.

#### Worker pool (`parallel/src/workerpool/`, formerly `@danielsimonjr/mathts-workerpool`)

**Purpose**: Forked Web-Worker / worker-thread pool management — spawns, schedules, and tears down workers.

```typescript
export function canUseWasm(): boolean;
export function canUseSharedMemory(): boolean;
export async function initializePool(config?: Partial<WorkerPoolConfig>): Promise<MathWorkerPool>;
export async function terminatePool(force?: boolean): Promise<void>;
```

Used by `ComputePool` and `WorkerPool` in the same package, and its public names are re-exported from `@danielsimonjr/mathts-parallel`. `MathWorkerPool` chunks typed arrays with `chunkTyped` / `chunkPairTyped`
(`slice`, not `subarray`, so each worker chunk owns its buffer region) and shares one `runChunks` helper
for generic `map` / `filter` dispatch. `forEachMultiIndex` in `multi-index.ts` has **no imports** so
`dist/worker.js` can use it for tensordot without pulling `core` or `parallel`; it is re-exported from
`.` as `@internal` for `ComputePool` (PR batch 5). Ships a `workerpool-browser-shim.ts` for the browser
build (its `canUse*` probes are the node/browser split).

---

## Function Component

### @danielsimonjr/mathts-functions (`functions/`)

**Purpose**: The math-function library — hundreds of functions via typed dispatch, spanning arithmetic,
trigonometry, statistics, signal processing, linear algebra, calculus, optimization, ML, graph algorithms, and
special functions. The host imports arithmetic, trigonometry, geometry, signal and image operations from their domain packages.

```typescript
// Single active graph reachable from src/index.ts, in three layers:
//   typed/       parallel-first typed implementations (statistics, signal, cas)
//   factories/   activated mathjs-derived factory functions (algebra, type, utils, …) using core/src/kernels/number
//   wasm/        JS-side *Dispatch bridges + WasmLoader (backend is assembly/src)
//                bridges/common.ts: asReadReturned / withAsTyped (f64 id 5, 8 B; i32 id 6, 4 B;
//                finally asUnpin + heap_reset). poly chebBasisRow / legendreBasisRow also
//                back the JS chebyshevFit / legendreFit paths. sort indexDispatch keys
//                policy by AS export name (argsort_f64 / rank_f64).

// Representative domains (each a src subtree under functions/src/):
//   numeric/     fsolve · minimize · quad · bspline · krylov · eigsh · interpn · monte · hermiteCubic …
//   index.ts     image operations from mathts-image
//   index.ts     signal operations from mathts-signal/internal/domain
// Public fft: factory matrix-functions/spectral/fft.ts; parallelFFT in signal/src/typed/signal-processing/fft.ts; shared fft-core-f64.ts; AS kernel assembly/src/ops/fft.ts
//   statistics/  re-exports and optional WASM dispatcher registration
//   ml/          ols · glm · logistic · kde · dbscan · regularized
//   graph/       traversal · community · optimization
//   special/     hypergeometric · jacobi · polygamma · polylog-struve-kelvin-barnes
```

Compiles under `strict: true`; ships its `.d.ts` tree via `tsc -p tsconfig.dts.json` (rollup-dts can't bundle
the graph). Depends on `core`, `matrix`, `parallel`, `expression`, `gpu`, `arithmetic`, `trigonometry`, `geometry` and `statistics`.

Sprint 2R clone-merge batch 4 keeps the public names `mapSlices`, `matrixFromColumns` /
`matrixFromRows`, factory `max` / `min`, factory and typed `print`, local `Decimal.max` /
`Decimal.min`, `ImmutableDenseMatrix.min` / `.max`, and `Index.min` / `.max`. The shared
bodies are core `_switch` (2-D transpose), `matrixFromVectorList` / `vectorLength`,
`reduceExtreme` (typed `larger` / `smaller`), `fillPrintTemplate`, `decimalExtreme`,
`_extreme` (cache slot + `smaller` argument order), and `_ends`.

Sprint 2R clone-merge batch 6 keeps the public names `expfit` / `logfit` / `powerfit`,
`chebyshevFit` / `legendreFit`, `struveH` / `struveL`, `kelvinBer` / `kelvinBei`, integer
`add` / `sub` and 𝔽_p `addP` / `subP`, `setIntersect` / `setDifference`, and `fibonacci` /
`lucas`. Shared internals are `linearFit` (coordinate maps; exp keeps `log(abs(y)||1e-15)`
and `exp(intercept)`), `solveAugmentedNormalEquations` (partial pivot, `|pivot| < 1e-14`),
`struveSeries` (ratio sign), `kelvinSeries` (`term0` / `denom`), `zipIntPoly`, `selectById`,
and `fibPair` (`lucas(0)` / `lucas(1)` stay direct). The helpers are not barrel-exported.

Sprint 2R clone-merge batch 7 keeps the public names `pageRank` /
`betweennessCentrality` / `eigenvectorCentrality`, factory `column` / `row`, sparse
`matrixFromColumns` / `matrixFromRows`, factory `fft` / `ifft`, the CAS
`renderCoeffTimes` call sites, `kNearestIndices`, and `kdTreeKNN`. The shared bodies
are `runCentralityRestarts` (each wrapper keeps `restarts === 1` with seed 0 and the
`{ranks}` / `{centrality}` keys), `slice2d` (`axis` 0 is a row, `axis` 1 is a column),
`buildSparseCscFromEntries`, `complexToInterleaved`, `renderCoeffTimes`, and
`rankNearest` (`kdTreeKNN` passes `Math.max(0, k)` so a negative `k` stays empty).

---

### @danielsimonjr/mathts-image (`image/`)

The [image package](../api/image.md) exports spatial filters, transforms, morphology,
deconvolution, enhancement and feature measurements. It uses shared signal kernels,
geometry primitives, matrix allocation guards and core special functions. It can be
installed without the functions package. The functions entry forwards the same bindings.

## Expression & Notebook Components

### @danielsimonjr/mathts-expression (`expression/`)

**Purpose**: The MathTS expression parser, AST, compiler, and evaluator — with a hardened access sandbox.

```typescript
// parse(str) → AST node tree → compile(node) → evaluate(scope)
// Node types: Constant / Symbol / Operator / Function / Accessor / Assignment / … Nodes
// Security: ALL property/method access routes through getSafeProperty / setSafeProperty / getSafeMethod
//           (expression/src/sandbox/customs.ts) — direct obj[name] is a sandbox bypass.
```

**Scalar toolkit** (`scalar-structure.ts`): `forEachScalar`, `mapScalar`, `scalarSize`,
`scalarDepth`, `scalarComplexity`, `scalarSymbols`, `scalarCanonical`,
`scalarCanonicalKey`, `scalarEquals`, `ScalarComplexityWeights`.

**Batch compile / gradients / fitting / Pareto / node bridge / numeric equivalence** live in `functions` (`scalar-compile.ts` for `compileScalar` and `compileScalarGradient`, `fit-scalar.ts` for `fitScalarParameters`, `scalar-node-bridge.ts`, `pareto-front.ts`, `numeric-equivalence.ts`). `numericallyEquivalent` samples with `SeededRng.next`, evaluates via `compileScalar`, and compares with core `nearlyEqual` (`consistent` is evidence, not proof).

The evaluator depends on `core`. `sandbox/sandbox.test.ts` is the
regression guard for safe-access. `RelationalNode` `_toString` / `_toTex` share `renderRelational`
(one precedence walk; string joins `' ' + op + ' '`, TeX uses `latexOperators` and `\left(\right)`
wraps). `filterTransform` / `forEachTransform` share `prepareTransformArrayAndCallback` for collection
and callback compilation; each transform still owns its `filter` / `forEach` call and
`createTransformCallback` placement.

### @danielsimonjr/mathts-workbook (`workbook/`)

**Purpose**: Headless runtime for `.mtsw` reactive YAML notebooks — parse, dependency-resolve, and execute
cells (which evaluate **MathTS expressions**, not TypeScript).

```typescript
export class WorkbookExecutor      // runCell / runAll (event stream) · runReport (continue-on-error)
export class Session
export class WorkbookTimeoutError

export function buildDependencyGraph, topologicalSort, detectCycles, toMermaid, toDOT, toTeX
export interface Workbook, Cell, CellResult, RunResult, RuntimeConfig, DependencyGraph
```

Ships an `mtsw` CLI (`run`/`validate`/`graph`) as a second entry point. Depends on `core`, `functions`,
`expression`, `plot`.

---

## Compatibility & Visualization Components

### @danielsimonjr/mathts-compat (`compat/`)

**Purpose**: mathjs-compatible API shim for drop-in migration (`create(all)`), pinning mathjs semantics
independently of `functions`.

```typescript
export function create(all): MathInstance
export const all
export interface MathInstance, CompatConfig
// math.add(1,2) · math.complex(3,4) · math.matrix([...]) — delegates to core types + operations
```

Intentionally reimplements some homonyms to guarantee mathjs behavior (guarded by
`compat/tests/parity/oracle-harness/parity-oracle.test.ts` pinning compat ≡ mathjs/numpy). Single-arg `zeros(n)`/`ones(n)` return a
length-`n` vector (mathjs parity). Depends on `core`, `expression`, `functions`, `geometry`,
`matrix`, `numbers`, `parallel` and `statistics`. Its statistics module (`compat/src/statistics/statistics.ts`)
is a thin binder to `@danielsimonjr/mathts-statistics/internal`, and its BigNumber power and
trigonometric paths call `@danielsimonjr/mathts-numbers/internal`.

`create(all, config)` seeds a per-instance config record and wraps surfaced methods with
`runWithConfig` from `@danielsimonjr/mathts-functions` so factories read the instance
overlay without mutating the process-wide `DEFAULT_CONFIG` (audit I-9 / #425).

### @danielsimonjr/mathts-plot (`plot/`)

**Purpose**: 2D/3D plotting — SVG/TikZ vector output plus a PNG/PDF render bridge, and the workbook chart
adapter.

```typescript
export class PlotRenderError
// plot() polymorphic API · 2D marks (scatter/bar/area/step/histogram/errorbar/quiver) · curve3d
// backends: SVG · TikZ (./tex) · PNG/PDF (./render bridge)
```

Its `.` entry is browser-safe (node code gated behind subpaths, verified by `bun run check:browser-safety`).
Depends on `core`, `functions`, `expression`.

---

## Arithmetic

`@danielsimonjr/mathts-arithmetic` depends on core, matrix and parallel. Its root exports `typedArithmetic`. The functions host shares these bindings, factory creators and the activated scope through `/internal`.

Arithmetic uses the matrix factories for division, powers, norms and dot products.
Its typed reductions handle numeric data directly and use scalar folds for exact inputs
when loaded alone. Statistics binds its reductions in `statistics/src/api-bindings/bindings.ts`.
Functions extends the shared factory scope with comparison and complex operations. This preserves
the identity of the typed exports across both entry points.

## Trigonometry

`@danielsimonjr/mathts-trigonometry` depends on core and matrix. Its root bindings include the typed functions and `typedTrigonometry`. The functions package imports those bindings and uses the factory creators from `/internal`.

## Geometry

`@danielsimonjr/mathts-geometry` depends on `core`, `matrix`, `parallel` and `trigonometry`.
The package provides distances, nearest-neighbour queries, convex hulls, Delaunay triangulations and Voronoi diagrams.
Other kernels cover polygon predicates, mass properties, intersections, shapes and [quaternion transforms](../../geometry/src/transforms/quaternion.ts).
The `functions`, `compat` and `statistics` packages depend on geometry.

## Statistics

`@danielsimonjr/mathts-statistics` depends on arithmetic, core, geometry, matrix and parallel.
Its `/kernels` entry provides the reduction factories, descriptive measures and selection algorithms.
Its `/internal/analysis` entry supplies the statistics and functions barrels with the same typed bindings.
The package owns distributions, regression, correlation tests, hypothesis tests, resampling and multivariate statistics.
The `/internal` entry provides the MathJS mode for compat.

The core `/special` entry supplies scalar gamma, beta, error functions and their supporting algorithms.
The core root remains independent of this entry.
The coverage gate keeps the kernel and facade floor for their original files.
It measures the analysis modules separately in the same LCOV report.
Functions registers optional WASM dispatchers for sorting, log-gamma, erfc and fitting.
Statistics uses the same JavaScript fallbacks when the host is absent.

## Numbers

`@danielsimonjr/mathts-numbers` (`numbers/`, 5 src files) depends on `core`. Its root re-exports the
core numeric types `Complex`, `Fraction` and `BigNumber`. It is not a thin re-export: its
`./internal` entry (`numbers/src/power.ts`, `numbers/src/trigonometry.ts`) owns the decimal power and
trigonometric kernels built on `core/src/decimal/`, which `compat` calls.

## Focused Re-export Packages

These entry points expose a subset of a parent package. Signal and units also own implementation code. See [functions ownership](./FUNCTIONS_OWNERSHIP.md).

| Package                           | Re-exports from | Surface               |
| --------------------------------- | --------------- | --------------------- |
| `@danielsimonjr/mathts-parser`    | `expression`    | expression parser     |
| `@danielsimonjr/mathts-ast`       | `expression`    | AST node constructors |
| `@danielsimonjr/mathts-evaluator` | `expression`    | compile / evaluate    |
| `@danielsimonjr/mathts-linalg`    | `matrix`        | matrix decompositions |

---

## Component Dependencies

The [package diagram](ARCHITECTURE.md#package-dependency-graph) shows selected dependency chains.
Use [the export report](repo-tools/package-export-surfaces.json) to check which package entry exposes a name.

- [CAS](../../cas/src/index.ts) imports the functions host's symbolic entry.
  [The domain](../../cas/src/domain/index.ts) includes `worksheet`, `symbolicEvaluate` and `solveBlock`.
- The [private Lean entry](../../lean/src/index.ts) joins certificate and witness writers with the reader.
  See [Lean integration](lean.md) for usage.
- [Workbench](../../workbench/index.mts) exposes `Sheet` for document state and `DesktopHost` for file and worker operations.
  The [host](../../workbench/host.mts) sends validated snapshots to the [worker](../../workbench/worker.mts).
  The worker uses the workbook executor. See [desktop execution](DATAFLOW.md#desktop-execution).
- The [parallel workspace](../../parallel/package.json) depends on core.
  The worker pool lives inside the package. Matrix depends on parallel.

---

**Maintained By**: Daniel Simon Jr.

## Exact algebra and combinatorics

`@danielsimonjr/mathts-algebra` uses core for Fraction and matrix for exact Hermite and Smith forms. Group abelianization uses integer cokernels. Character tables use the cyclotomic field operations. Diagram and Hecke products use exact Laurent coefficients. Schur functions use sparse Laurent polynomials. Young tableaux and finite orders need no external dependencies. The existing functions factories stay in their own package. See the [API](../api/algebra.md).

## Verification

Run `bun run tools:deps` to update the [repository reports](repo-tools/).
Run `repo-tools check . --docs=docs/Architecture` to verify the table against a fresh graph.

| Claim        | Value | Source                                               |
| ------------ | ----- | ---------------------------------------------------- |
| totalModules | 6     | [Repository graph](repo-tools/dependency-graph.json) |
