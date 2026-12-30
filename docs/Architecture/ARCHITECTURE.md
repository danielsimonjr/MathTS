# MathTS Architecture

## System Overview

The [root manifest](../../package.json) defines the workspace packages.
Turborepo orders builds and type checks. AssemblyScript builds the shared WASM binary.
The matrix and functions packages copy the binary into their distributions.
Workbench uses [its own build script](../../workbench/build.mjs) for the Node API, desktop host, preload and renderer.

The [inventory](repo-tools/FILE_INVENTORY.md) covers tracked TypeScript and JavaScript files.
The [test report](repo-tools/TEST_COVERAGE.md) shows direct imports from tests.
The [package surfaces](repo-tools/package-export-surfaces.json) describe exports that the static analysis resolves.
Check the package manifest for subpath conditions and runtime files.
The `functions` build also emits TypeScript declarations with `tsc`.

## Package Dependency Graph

The diagram shows selected runtime dependencies from the workspace manifests.
Each arrow points from a package to a dependency.

```mermaid
flowchart TD
  workbench --> workbook
  workbook --> plot
  plot --> functions
  cas --> functions
  lean --> functions
  compat --> functions
  functions --> expression
  functions --> statistics
  statistics --> arithmetic
  arithmetic --> matrix
  functions --> image
  image --> signal
  signal --> geometry
  geometry --> trigonometry
  trigonometry --> matrix
  autograd --> tensor
  tensor --> matrix
  matrix --> parallel
  matrix --> gpu
  parallel --> core
  expression --> core
  core --> typed-function
  knots --> topology
  topology --> algebra
  fusion --> algebra
  lie --> algebra
  algebra --> matrix
```

The [CAS entry](../../cas/src/index.ts) re-exports `@danielsimonjr/mathts-functions/internal/cas`.
The [functions entry](../../functions/src/index.ts) imports the [domain code](../../cas/src/domain/index.ts) directly.
The shared build keeps both entries on the same constructors and assumption store.

Arithmetic and trigonometry own typed operations and share their factory
creators with functions through their internal entries. `geometry` owns the native geometry
kernels, and `statistics` owns the native statistics kernels that functions and
statistics use through the statistics package root. `statistics` owns the reduction factories, descriptive measures and selection
algorithms. Its `./internal/analysis` entry supplies distributions, hypothesis tests,
regression and probability to both public barrels. The scalar kernels use
`@danielsimonjr/mathts-core/special`. The core root does not import this entry.
The workspace dependency check includes peer and development dependencies. `numbers` re-exports the
core numeric types at its root and owns the decimal power and trigonometric kernels that compat
calls through `@danielsimonjr/mathts-numbers/internal`. The four focused re-export packages
(`parser`, `ast`, `evaluator`, `linalg`) remain leaves. See [functions ownership](./FUNCTIONS_OWNERSHIP.md) for the image, signal, GPU, matrix, statistics and units adapters. Run `bun run docs:deps` for the full cross-package import table in
`DEPENDENCY_GRAPH.md`.

### Circular Dependencies

Use the [repository graph](repo-tools/DEPENDENCY_GRAPH.md) to inspect runtime and type-only edges.
The following boundaries prevent specific cycles.

| Modules                                                                                       | Boundary                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `functions/src/shared/is.ts` and `matrix/src/bridge/matrix-factories/collection-ops/map.ts`   | Functions defines hot-loop guards locally. Matrix supplies the shared map and ordering factories. `isObjectWrappingMap` comes from `@danielsimonjr/mathts-core/internal` (`functions/src/support/native-chain.ts`, `functions/src/support/index.ts`), so the type guards and the map helpers stay independent. |
| `expression/src/guards/is.ts`                                                                 | `expression/src/guards/is.ts` imports no map module, so the expression guards and map helpers stay independent.                                                                                                                                                                                                |
| `functions/src/support/evaluate.ts`, `functions/src/typed/index.ts`, `functions/src/cas/`     | The package entry `functions/src/index.ts` re-exports the CAS barrel. `functions/src/typed/index.ts` does not re-export `cas`, so `typed/index.ts` and `cas` have no edge between them.                                                                                                                        |
| `matrix/src/types/DenseMatrix.ts` and `matrix/src/types/SparseMatrix.ts`                      | `DenseMatrix` has no import of `SparseMatrix`. `toSparse()` returns the `Matrix` base type, and `SparseMatrix` registers itself with `DenseMatrix` at module load.                                                                                                                                             |
| `matrix/src/backends/BackendManager.ts` and `matrix/src/backends/config.ts`                   | `OperationType` is defined in `config.ts`. `BackendManager.ts` imports `config.ts`, and `config.ts` imports only `Backend.ts`.                                                                                                                                                                                 |
| `compat/src/matrix/compat-matrix-model.ts`, the sparse wrapper, and the other matrix surfaces | The shared helpers live in `compat/src/matrix/compat-matrix-ownership.ts` and `compat/src/matrix/compat-matrix-promotion.ts`. The model imports those helpers, and the helpers do not import the model.                                                                                                        |

## Core Systems

The shared mathjs factory substrate lives in `core/src/factory-substrate/`.
It imports core modules and `typed-function`. Downstream packages access it through
`@danielsimonjr/mathts-core/factory-substrate`. The functions package injects the configuration
runner and event emitter, and supplies concrete matrix constructors at activation time.

The native decimal helpers live in `core/src/decimal/`: the exact bigint `integerSqrt` and the
BigNumber power and trigonometric kernels that reproduce the digits of decimal.js 10. They are
exported through `@danielsimonjr/mathts-core/internal` only. `@danielsimonjr/mathts-numbers`
builds on them in `numbers/src/power.ts` and `numbers/src/trigonometry.ts` and exports
`decimalPower`, `nativeRationalPower` and `decimalTrig` from `@danielsimonjr/mathts-numbers/internal`.
compat calls those numbers kernels. `decimal.js` is a compat devDependency for the oracle, not a runtime dependency.
`functions` re-exports `integerSqrt` in its number-theory API.

### 1. Type System

Three native numeric types with full method sets:

| Type      | Methods | Capabilities                                                                                      |
| --------- | ------- | ------------------------------------------------------------------------------------------------- |
| Complex   | 83      | Arithmetic, trig, hyperbolic, transcendental, polar/rectangular                                   |
| BigNumber | 96      | Arithmetic, comparison, rounding, **22 math methods** (sin, cos, exp, ln, etc. via Taylor series) |
| Fraction  | 61      | Arithmetic, comparison, rounding, GCD/LCM                                                         |

[Core dispatch](../../core/src/typed.ts) exposes guards including `isNumber`, `isComplex`, `isFraction`, `isBigNumber` and `isMatrix`.

**Seeded RNG (`core/src/numeric/rng.ts`).** `createSeededRng` wraps Mulberry32 with
`next`, `nextInt`, Box–Muller `normal` (pair cached per instance), and `fork(label)` for
splittable child streams (FNV-1a over parent seed bytes and label). Number seeds use
`| 0` like `mulberry32`; string seeds hash UTF-8. Existing tensor/functions samplers still
call `mulberry32` directly.

### 2. Type Dispatch

The `typed-function` package provides runtime type checking and multiple dispatch.
`TypeRegistry` manages type definitions and conversions. `mathTyped` creates
typed function instances that select implementations based on argument types.

Supported types: number, boolean, string, BigInt, Complex, Fraction, BigNumber,
DenseMatrix, SparseMatrix, Array.

### 3. Factory Pattern

Two function layers coexist in `functions/`. Both are wired into the single
active graph reachable from `functions/src/index.ts`:

| Layer                      | Location                    | Status           |
| -------------------------- | --------------------------- | ---------------- |
| Native typed functions     | `functions/src/typed/`      | Active, exported |
| Activated mathjs factories | `functions/src/<category>/` | Active, exported |

`functions/src/factories/index.ts` activates the 19 modules in `tiers/` in order.
Each tier reads the shared scope after the previous tier updates it.
`conversions.ts`, `aliases.ts`, and `expression-transforms.ts` run after tier 19.
The functions build combines these modules in the same order to preserve the registry namespace and chunk bindings.
Matrix and unit factories live in
`matrix/src/bridge/matrix-factories/` and `units/src/conversion/`.
`typed-function/src/mathts-typed.ts` owns dispatch, conversion order and the type registry.
`core/src/typed.ts` binds the numeric classes and guards once for core and its function registry.
The expression
package exports `createParser` from `expression/src/parsing/parser-factory.ts`.

Clone-merge batch 4 (Sprint 2R) shares internals across those factories without
changing public names: `mapSlices` calls core `_switch`; `matrixFromColumns` /
`matrixFromRows` share `matrixFromVectorList` and `vectorLength`; factory `max` /
`min` share `reduceExtreme`; factory and typed `print` share `fillPrintTemplate`.
Clone-merge batch 6 shares typed numeric internals without changing public names:
`expfit` / `logfit` / `powerfit` call `linearFit`; `chebyshevFit` / `legendreFit`
and the poly WASM JS fallback call `solveAugmentedNormalEquations`; Struve and
Kelvin series share ratio-sign / term options; integer and 𝔽_p add/sub call
`zipIntPoly`; set intersect/difference call `selectById`; `fibonacci` / `lucas`
call `fibPair`.

`FunctionRegistry` stores factory registrations, `createFactory` resolves
dependencies, and the `math` singleton provides the fully configured instance.

### 4. Matrix Backends

`BackendManager` selects **JS and WASM** from size and operation type (GPU is not
registered in `backendRegistry` — only js + wasm in `register-backends.ts`):

| Backend     | Implementation         | Threshold                                                                                                                         |
| ----------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| JSBackend   | Pure TypeScript        | Always (default)                                                                                                                  |
| WASMBackend | AssemblyScript + SIMD  | The [default multiply threshold](../../matrix/src/backends/config.ts) is 13,824. Public `lu`, `qr` and `cholesky` use JavaScript. |
| GPUBackend  | WebGPU compute shaders | Dormant in `BackendManager`; use explicit `gpuMatmul` / `gpuMatrixBackend` or `enableGpu()` fused paths in functions              |

BackendManager applies per-operation WASM thresholds, backend availability, and
optional adaptive tuning — not automatic GPU selection.

Matrix types: DenseMatrix (Float64Array-backed), SparseMatrix (CSR format).
Decompositions: SVD, LU, QR, Cholesky, eigendecomposition.

### 5. Parallel Execution

ComputePool manages Web Workers for parallel operations.
Chunk strategies determine optimal data partitioning. ThresholdDispatcher
decides whether to parallelize based on data size (7 threshold categories).

Results wrapped in `ParallelResult<T>` with result data, duration, chunk count, and parallelization flag.

`ComputePool` exposes an `OpName` union type covering all recognised kernel
names (element-wise, reduction, linear-algebra, signal, geometry, and special
functions). A `thresholdByOp` map (`Partial<Record<OpName, OpThreshold>>`)
stored in `ComputePoolConfig` lets callers override the global
`thresholdElements` for individual ops. Default thresholds in
`DEFAULT_THRESHOLD_BY_OP` were measured on a CI container and sourced from
`tools/benchmark/parallel/run.ts`. `OpThreshold` accepts a number
or the string aliases `'never'` / `'always'`.

**Which public functions are effectively parallelized** — and each op's
threshold — is a **generated artifact**, not a hand-maintained list: per public
`mathTyped` function, `bun run docs:deps` scans its worker-pool routing and pairs
it against `DEFAULT_THRESHOLD_BY_OP` (parsed straight from
`parallel/src/ComputePool.ts`), emitting
`parallel-pairing.md` / `parallel-pairing.json` (generated by `bun run docs:deps`, not
committed) — the
parallel analog of §6a's `wasm-pairing.md`. The `parallel-pairing.md` report
gives the counts of effectively parallelized, threshold-disabled and non-parallel
typed functions. The **effective** set is the compute-bound ops — `matmul` (4,096),
`tensordot` (8,192), `matrixPower` / `characteristicPolynomial` (9,216), the
hypothesis tests (4,096), `erfc` (100,000), `besselJ` (1,000,000), `spectrogram`
(65,536), `sampleChunk` (100,000). The **threshold-disabled** ops (`'never'`) are the
memory-bound element-wise arithmetic / transcendentals (`add`, `multiply`, `exp`,
`sin`, …) and small reductions (`sum`, `mean`, `variance`), where a benchmark found
worker overhead dominates at every tested size; their pool wiring
is kept so a future retune can switch them on without code churn.

### 6. WASM Layer

MathTS has **one WASM backend: AssemblyScript** (`assembly/`). AssemblyScript is
the sole WASM toolchain for both the `matrix` and `functions` packages, and
dispatch is **AS → JS**.

#### 6a. AssemblyScript WASM (`assembly/`)

AssemblyScript compiles to a single WebAssembly binary (`mathts-as.wasm`,
bundled into both `matrix/dist/wasm/` and `functions/dist/wasm/`), compiled from
the AssemblyScript sources under `assembly/src/`. The exact export counts
(functions, numeric globals, linear memory), the AssemblyScript source-file count,
and the per-category function breakdown are **generated, not hand-maintained** —
probed from the built `.wasm` via `WebAssembly.Module.exports()` by
`bun run docs:deps` and emitted to
`wasm-pairing.md` › _WASM binary exports_ (not committed)
(rebuild the binary first with `bun run build:wasm`). The function and total export
counts of the binary live in the generated report, so they cannot drift out of this
document.

The binary is SHA-384 integrity-verified before instantiation and numerically
verified to <1e-9 vs mpmath for the special-function kernels (see
`docs/Architecture/WASM_ACCELERATION.md`).

#### 6b. WASM Bridge Layer

- **[WASMBackend](../../matrix/src/backends/wasm/WASMBackend.ts)** checks the live multiplication threshold and the scratch allocation size.
  [Dense arithmetic](../../matrix/src/types/dense/arithmetic.ts) reaches the backend through `tryDenseMultiply`.
  [BackendManager](../../matrix/src/backends/BackendManager.ts) also exposes multiplication directly.
  Both paths measure work as `rows(A) × cols(A) × cols(B)`.
  See the [dispatch flow](DATAFLOW.md#2-matrix-backend-selection-flow).
  Element-wise ops, transpose, reductions, and `eig`/`svd` were
  measured slower on WASM and run on JS; FFT/IFFT is not a matrix-backend op.
- **`functions/src/wasm/`**: The `functions` package's own AS bridges
  (`bridges/`, `elementwise/`, `special/`, `poly/`, `sort/`, `signal/`,
  `interpolation/`, `bitwise/`, …) plus `functions/src/wasm/WasmLoader.ts`,
  which loads the package-local `mathts-as.wasm` copy. Dispatch is AS → JS.
- **`core/src/platform/wasm-loader.ts`** (exported via `@danielsimonjr/mathts-core/internal`):
  the **shared** SHA-384 integrity logic (`sha384OfBuffer` / `loadWasmManifest` /
  `verifyWasmIntegrity`), packaged-artifact resolution
  (`resolvePackagedWasm` / `defaultWasmLocation`), and `WasmModuleLoader`
  (`load` / cached `loadModule` / `getImports`) are single-sourced here; each
  package's `wasm/resolve.ts` re-exports the path helpers and injects its own
  `import.meta.url`, and matrix's `backends/wasm/integrity.ts` re-exports the integrity
  helpers. Node `fs`/`crypto` stay
  behind lazy dynamic `import()`, so this stays off core's browser-safe `.` entry.
  The functions loader extends `WasmModuleLoader`. The matrix backend loads
  its own binary in `loadAsModule` and uses the same integrity helpers.

(The earlier alternate native-WASM backend, its loader and bridge, and the
WASM backend-selection env var were all removed — there is no longer a backend
to choose between.)

#### 6c. Three-Tier Performance Model

The matrix package falls back to JavaScript for multiplication when WASM is unavailable.
The [registration module](../../matrix/src/backends/register-backends.ts) installs the synchronous dense product hook.
Deterministic mode keeps multiplication on JavaScript.

`ComputePool` parallelizes only the ops listed in `parallel-pairing.md` (for example
`matmul` at 4,096 elements). It is not an automatic third tier on top of WASM matrix
ops. WebGPU is separate: explicit `gpuMatmul` (no `enableGpu()`), or `enableGpu()` for
fused paths at `GPU_MIN_ELEMENTS` (65,536) and GPU FFT at 262,144 — not `BackendManager`.

For bitwise operations on `Int32Array` inputs, both `ComputePool` (`bitAnd`, …) and
`functions/src/wasm/bitwise/` stay on in-process JavaScript: worker thresholds are
`'never'` and `wasmPolicyAllows` has no bitwise band, so the WASM bridge returns
`null` in production.

### 7. Expression Package

Parser ported from mathjs (15 node classes plus the `Node` base, in
`expression/src/node/`). The package builds successfully and is **fully
functional end-to-end**: the compiler (an AST interpreter) and evaluator (`evaluate()`, `compileExpression()`)
work. The evaluator uses a sandbox (safe-access helpers in
`expression/src/sandbox/customs.ts`).

**ScalarNode toolkit** (`expression/src/scalar-tree/scalar-structure.ts`, barrel
`expression/src/index.ts`): `forEachScalar`, `mapScalar`, `scalarSize`,
`scalarDepth`, `scalarComplexity`, `scalarSymbols`, `scalarCanonical`,
`scalarCanonicalKey`, `scalarEquals`, and `ScalarComplexityWeights`.
Canonical keys flatten `+` and `*`, rewrite `a-b` to `a+(-1)*b` and `a/b` to
`a*b^-1`, and do not constant-fold `^` (for example `2^3` stays a power node).

**Batch scalar compile** (`functions/src/scalar/scalar-compile.ts`): `compileScalar`
lowers a `ScalarNode` to a register tape over column `Float64Array`s with a
per-row validity mask; `compileScalarGradient` extends the same interpreter with
one gradient lane per parameter (unaries from `DUAL_UNARY_RULES`, explicit `^`
partials). `fit-scalar.ts` freezes valid rows and fits parameters with
`levenbergMarquardt`, `bfgs`, or `nelderMead` on compiled residuals and gradients.
No `eval` / `new Function` and no WASM load.

**Scalar node bridge** (`functions/src/scalar/scalar-node-bridge.ts`): `scalarToNode`,
`nodeToScalar`, `simplifyScalar`, and `scalarToTex` call the wired node
constructors and `simplify` / `Node.toTex`; they do not parse a formula string.

**Pareto front** (`functions/src/scalar/pareto-front.ts`): `paretoFront`, `scoreFront`,
`selectFrontModel` — not `paretoDist`.

**Numerical equivalence** (`functions/src/scalar/numeric-equivalence.ts`):
`numericallyEquivalent` draws sample points with `SeededRng.next`, batch-evaluates
both `ScalarNode` trees through `compileScalar`, and compares rows with core
`nearlyEqual`. A `consistent` verdict is evidence, not proof of symbolic equality.

### 8. Workbook Runtime

YAML-based reactive notebooks (.mtsw files):

- **Parser**: YAML to Workbook with typed cells
- **Graph**: Dependency resolution via topological sort with cycle detection
- **Executor**: Three modes (reactive, sequential, manual). `executeCode()` is implemented — cells are evaluated through `evaluate()` from the functions package.

## Integration Architecture

### Type Bridge

`registerNativeTypes()` adds mathjs duck-typing markers (`isComplex`, `isFraction`,
`isBigNumber`) to native type prototypes, allowing synced factories to recognize
native type instances.

### Factory Bridge

`initTypeBridge()` connects the native `mathTyped` dispatch system with the synced
mathjs `createTyped` instance, enabling factories from both layers to interoperate.

The [functions entry](../../functions/src/index.ts) exposes activated factories and typed functions.
Inspect [the repository graph](repo-tools/DEPENDENCY_GRAPH.md) to follow imports from a particular entry.

## Build Pipeline

The package manifests define the build commands. Examples include the following steps.

| Package                  | Build Variation                                                             |
| ------------------------ | --------------------------------------------------------------------------- |
| arithmetic, trigonometry | Root and internal entries                                                   |
| core, plot               | No entry argument for `tsdown`                                              |
| functions, matrix        | Also runs `scripts/copy-wasm.mjs`                                           |
| workbench                | Bundles `index.mts`, `cli.mts`, worker and desktop entries with `build.mjs` |
| workbook                 | Three entries (`index.ts`, `cli.ts`, `run-worker.ts`)                       |
| assembly                 | AssemblyScript (`asc`) only                                                 |

Turbo tasks: `test` and `typecheck` depend on `["^build", "build"]` (upstream packages
and each package's own `build` — tests import built `dist/`). `expression#typecheck`
also waits on `matrix` and `functions` builds.

## Module Summary

The generated `DEPENDENCY_GRAPH.md` lists active and dormant files per package.
Run `bun run docs:deps` to refresh it. Typed arithmetic and trigonometry count toward
their respective packages. Shared collection kernels count toward matrix.

## Verification

Run `bun run tools:deps` to update the [repository reports](repo-tools/).
Run `repo-tools check . --docs=docs/Architecture` to verify the table against a fresh graph.

| Claim                | Value | Source                                               |
| -------------------- | ----- | ---------------------------------------------------- |
| totalModules         | 6     | [Repository graph](repo-tools/dependency-graph.json) |
| runtimeCircularDeps  | 1     | [Repository graph](repo-tools/dependency-graph.json) |
| typeOnlyCircularDeps | 2     | [Repository graph](repo-tools/dependency-graph.json) |
