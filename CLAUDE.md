# CLAUDE.md

> See `AGENTS.md` for tool-agnostic rules (build/test, file boundaries, and a
> "where to find X" navigation map). This file adds Claude-specific invariants
> and the full monorepo reference.

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

MathTS is a TypeScript rewrite of mathjs with WASM/WebGPU/WebWorker optimization. It uses a Bun-managed npm-workspaces monorepo with Turborepo orchestration. All packages are ESM-only (`"type": "module"`), target ES2022, and use `tsdown` for bundling with `vitest` for testing.

It also includes a Scientific Workbook system (`.mtsw` files) for reactive YAML-based notebooks.

## Build & Development Commands

```bash
# From repo root (Bun is the package manager — see docs/roadmap/BUN_MIGRATION.md):
bun install
bun run build               # turbo run build (all packages)
bun run dev                 # turbo run dev (watch mode, all packages)
bun run test                # turbo run test (all packages) — NOT `bun test`
bun run test:coverage       # turbo run test:coverage (coverage scoped to an include-list in vitest.config.ts)
bun run typecheck           # turbo run typecheck (all packages)
bun run lint                # turbo run lint (all packages)
bun run format              # prettier --write all files
bun run format:check        # prettier --check (CI)

# WASM builds. AssemblyScript is the SOLE WASM backend for the whole repo
# (functions + matrix).
bun run build:wasm          # AssemblyScript build (assembly/ package) — the only WASM build
                            # (`bun run build` also runs it first; turbo orders matrix/functions after it)
bun run test:wasm           # AssemblyScript WASM tests
bun run test:wasm:integration  # Cross-package WASM integration tests (tests/wasm/)

# Single package:
bunx turbo build --filter=@danielsimonjr/mathts-core
bunx turbo test --filter=@danielsimonjr/mathts-matrix

# Run specific test file (from repo root):
bunx vitest run core/tests/utils.test.ts
bunx vitest run matrix/tests/types/DenseMatrix.test.ts

# Run tests for one package directly:
cd core && bunx vitest run
cd matrix && bunx vitest run

# Typecheck a single package:
cd functions && bunx tsc --noEmit

# Coverage measurement is scoped to an explicit include-list in root vitest.config.ts.
# Prefer the script via Bun — it goes through Turbo for caching:
bun run test:coverage

# Pre-push gate (required before every push; runs lint + format:check + code-docs +
# the bundle size report — run `bun run build` first, the report reads dist/):
bun run prepush
```

## Monorepo Structure

### Workspaces (in `package.json`)

31 npm workspace packages:

```
typed-function/            # @danielsimonjr/mathts-typed-function - forked type dispatch system
core/                      # @danielsimonjr/mathts-core - types, typed-function integration, factory
matrix/                    # @danielsimonjr/mathts-matrix - DenseMatrix, SparseMatrix, backends (JS/WASM/GPU)
gpu/                       # @danielsimonjr/mathts-gpu - shared WebGPU foundation (GPUContext/BufferPool/ShaderManager/detect; no domain kernels)
tensor/                    # @danielsimonjr/mathts-tensor - rank-N dense Tensor (Float64Array-backed)
autograd/                  # @danielsimonjr/mathts-autograd - forward + reverse-mode autodiff over Tensor
functions/                 # @danielsimonjr/mathts-functions - math functions via typed dispatch
parallel/                  # @danielsimonjr/mathts-parallel - ComputePool, WebWorker operations
expression/                # @danielsimonjr/mathts-expression - parser/evaluator
workbook/                  # @danielsimonjr/mathts-workbook - .mtsw notebook runtime + CLI
assembly/                  # @danielsimonjr/mathts-wasm - AssemblyScript WASM (the sole WASM backend; build: asbuild:debug/release)
compat/                    # @danielsimonjr/mathts-compat - mathjs API compatibility shim
plot/                      # @danielsimonjr/mathts-plot - 2D/3D plotting (SVG/TikZ + PNG/PDF render bridge; workbook chart adapter)

arithmetic/                # @danielsimonjr/mathts-arithmetic - typed arithmetic and leaf factories (./internal)
trigonometry/              # @danielsimonjr/mathts-trigonometry - typed trigonometry and leaf factories (./internal)
statistics/                # @danielsimonjr/mathts-statistics - reductions, distributions, inference and probability

# Focused re-export packages (thin entry points; no duplicated implementation):
parser/                    # @danielsimonjr/mathts-parser - expression parser surface (re-exports expression)
ast/                       # @danielsimonjr/mathts-ast - expression AST node constructors (re-exports expression)
evaluator/                 # @danielsimonjr/mathts-evaluator - compile/evaluate (re-exports expression)
units/                     # @danielsimonjr/mathts-units - Unit / dimensional analysis (re-exports core)
numbers/                   # @danielsimonjr/mathts-numbers - Complex/Fraction/BigNumber (re-exports core)
linalg/                    # @danielsimonjr/mathts-linalg - matrix decompositions (re-exports matrix)
topology/                    # @danielsimonjr/mathts-topology - Finite complexes, homology and persistence
lie/                    # @danielsimonjr/mathts-lie - Root systems and exact Lie characters
knots/                    # @danielsimonjr/mathts-knots - Oriented diagrams and link polynomials
fusion/                    # @danielsimonjr/mathts-fusion - Fusion rings, modular data and invariants
algebra/                   # @danielsimonjr/mathts-algebra - exact Laurent and quantum arithmetic
image/                     # @danielsimonjr/mathts-image - image processing, morphology, features and transforms
lean/                      # Private Lean integration, optional installed toolchain only
signal/                    # @danielsimonjr/mathts-signal - signal processing, filters, transforms and wavelets
```

### Dependency Graph

```
# Per-package dependencies (verified from each package.json — source of truth):
core        → typed-function (@danielsimonjr/mathts-typed-function workspace)
parallel    → workerpool (npm alias), core        # core for stable numeric primitives; the low-level pool is parallel/src/workerpool
#                                                  (pairwiseSum/norm2/…) and rowMajorStrides; still NOT matrix
expression  → core
matrix      → core, parallel, gpu
tensor      → core, matrix
autograd    → core, tensor
arithmetic → core, matrix, parallel
trigonometry → core, matrix
statistics  → arithmetic, core (including /special), geometry, matrix, parallel
functions   → core, matrix, parallel, expression, gpu, arithmetic, trigonometry, geometry, statistics
workbook    → core, functions, expression, plot
compat      → core, matrix, parallel, functions
plot        → core, functions, expression

# Same edges read as "← is depended on by":
typed-function ← core
# The worker pool (`parallel/src/workerpool`) has a test-only devDependency on core
# (worker-numerics parity); the published worker does not import core.
core           ← expression, matrix, arithmetic, trigonometry, tensor, autograd, functions, workbook, compat, plot, parallel
parallel       ← matrix, arithmetic, functions, compat
expression     ← functions, plot, workbook
matrix         ← tensor, arithmetic, trigonometry, functions, compat
arithmetic     ← statistics, functions
statistics     ← functions, compat
trigonometry   ← functions
tensor         ← autograd
gpu            ← matrix, functions

# Focused re-export packages (leaf; depend only on the package they re-export):
core       ← numbers, units
expression ← parser, ast, evaluator
matrix     ← linalg
functions  ← signal
```

> Generated, always-current form: `docs/Architecture/DEPENDENCY_GRAPH.md` (`bun run docs:deps` writes it; the
> repository does not commit it).

### Package Build Details

Every package builds JS with tsdown and declarations with tsc: `tsdown src/index.ts --format esm && tsc -p tsconfig.dts.json` (a `.d.ts` tree, emitted under `nodenext` via `tsconfig.dts.base.json` so relative specifiers carry `.js`). tsdown reads its options from the `tsdown` key of each package's `package.json` (`core`, `parallel`, `plot` and `workbook` use a `tsdown.config.ts` instead). Three options are mandatory: `dts: false`, `fixedExtension: false` and `outputOptions.comments.jsdoc: false`. **Never let tsdown emit declarations**: it turns `dts` on by itself when `package.json` has a `types` field, and the `tsc` tree is the declaration source (`index.d.ts` there is a thin re-export file), so tsdown must not write a second one. `fixedExtension: false` keeps the output `dist/index.js` (tsdown's node default is `.mjs`, which the `exports` map does not name). `jsdoc: false` keeps JSDoc out of the JS, as tsup did; the `.d.ts` tree carries it. Variations:

- **core / workbook / plot**: config-driven `tsdown` (`tsdown.config.ts` holds the entries; workbook builds `src/index.ts`, `src/cli.ts`, `src/run-worker.ts`).
- **parallel**: config-driven `tsdown` (`tsdown.config.ts` builds `src/index.ts` and the worker `src/workerpool/worker.ts`, emitted as `dist/worker.js`); then `tsdown --config tsdown.browser.config.ts` (the `browser` export condition: `browser.js` and `worker.browser.js`, with the fork inlined and no bare `workerpool` import) and `node scripts/postbuild.mjs` (fails the build if a `.d.ts` imports `workerpool`, has a triple-slash reference or names the DOM `Transferable`). Both worker scripts are internal assets resolved from the package root by `resolveDefaultWorkerScript()`. The worker pool lived in `packages/workerpool` (`@danielsimonjr/mathts-workerpool`) before it was merged into `parallel`.
- **matrix / functions**: then `node scripts/copy-wasm.mjs`, which co-locates the AS binary as `dist/wasm/mathts-as.wasm` and FAILS if it is missing.
- **assembly**: AssemblyScript build (`asc src/index.ts`) + wasm manifest generation (`gen:manifest`).
- **`build:prod`** is `build` with `--minify` on the tsdown step (tree-shaking is tsdown's default); **`dev`** is the tsdown step with `--watch --on-success "<the rest of build>"`. Keep all three in step when a build changes.

## Architecture

### Code in `functions/` (single active graph)

Everything remaining in `functions/src/` is reachable from `functions/src/index.ts` — there is **one** active code graph, not the old active/dormant split:

- **Arithmetic** lives in `arithmetic/src/`. The root and the functions host re-export the same typed functions from `/internal`. The shared factory scope, activated arithmetic and `arith-factories/` creators live there. Matrix solvers and collection helpers come from `@danielsimonjr/mathts-matrix/internal`. The functions host registers its statistics and relational factories when it loads.
- **Trigonometry** lives in `trigonometry/src/`. Its root re-exports the typed operations from its own `/internal` entry. Functions imports those same objects and uses the internal factory creators. Shared collection kernels and the matrix bridge live in `matrix/src/` behind `/internal`.
- **Typed functions** (`functions/src/typed/`): parallel-first implementations using `@danielsimonjr/mathts-core` typed dispatch (e.g. `statistics.ts`, `signal.ts`, `cas.ts`). Exported directly from `index.ts`.
- **Activated mathjs factories** (`functions/src/factories/index.ts` + the category dirs it imports — `algebra/`, `type/`, `utils/`, etc.): factory-pattern functions that originated from the mathjs fork and have since been **wired into the live graph** via `factories/index.ts` (re-exported from `index.ts`). These ARE built and shipped.
- **WASM bridges** (`functions/src/wasm/`): the `*Dispatch`/`wasm-bridge.ts` bridges imported by `typed/` (`elementwise/`, `special/`, `sort/`, `signal/`, `poly/`, `interpolation/`, `bitwise/`), the shared `bridges/common.ts`, the canonical scalar modules in `special/` (imported by both `typed/special/` and the special bridge), plus `WasmLoader.ts` / `integrity.ts` / `resolve.ts`. The real WASM backend is `assembly/src/` (built by `npm run build:wasm`); these are only the JS-side dispatch/loader surface.

> **History (2026-06-27 dormant purge):** functions/ previously carried a large _second_ layer — unexported, unreachable synced-mathjs code that the (now-dead) `.ts→.ts` sync model dumped in. After the mathjs TS-split broke syncing, that dormant remnant was deleted: **455 files / ~58.6k LOC** across `functions/` + `core/`, the largest single chunk being the entire dead `functions/src/expression/` mirror (313 files — the real expression evaluator lives in the `expression` package, wired via `factories/evaluate.ts`). A handful of legacy synced files were KEPT because they are exercised by their own direct tests (`signal/src/signal/transforms/fft.ts`, `signal/src/signal/correlation/conv.ts`, `core/src/decimal/engine/decimal.ts`).

> **History (2026-06-27 vestigial WASM-source purge):** a _second_ dead layer under `functions/src/wasm/` — pre-migration AssemblyScript source written as `.ts` (using AS intrinsics `usize`/`i32`/`f64`/`load`/`store`/`v128`) — was deleted: **26 files / ~14k LOC** (`matrix/`, `algebra/`, `complex/`, `geometry/`, `logical/`, `numeric/`, `plain/`, `relational/`, `set/`, `signal/{fft,processing}.ts`, `simd/`, `special/functions.ts`, `statistics/`, `string/`, `utils/workPtrValidation.ts`) plus the `wasm/index.ts` aggregator that re-exported them. They were unreachable from `functions/src/index.ts` and only soft-imported by the `tests/wasm/typescript-integration.test.ts` skip-on-fail smoke test (since trimmed). The real WASM backend is `assembly/src/`; these `.ts` copies generated ~9k false `no-undef` lint warnings on AS intrinsics.

`functions/tsconfig.json` now uses `strict: true` (flipped 2026-06-27). The former ~430 strict-mode violations across the active graph (activated factories like `arithmetic/src/arith-factories/floor.ts`, `algebra/simplify.ts`, plus the path-mapped `expression`/`core` sources) were fixed honestly — no blanket `any`/`@ts-ignore`. The single largest root cause was typed-function dispatch: the published `SignatureFunction` (`(...args: unknown[]) => unknown`) rejected concrete-typed implementations under `strictFunctionTypes` (params are contravariant); the fix introduced `MathTSTyped`/`SignatureImpl` in `typed-function/src/mathts-typed.ts` (and mirrored input-position types in `core/src/factory-substrate/runtime/typed.ts`) using the `never[]` top-type for "any function" in input positions, collapsing ~300 errors. The remainder were genuine null-safety guards / narrowing (and two CSparse port typos in `csChol`/`csSqr` fixed at root).

Import shared factories, matrix algorithms, numeric helpers and the configuration view from `@danielsimonjr/mathts-core/factory-substrate`. They live in `core/src/factory-substrate/` alongside the shared helpers in `core/src/`. The functions host supplies the event emitter and seeded configuration scope. Matrix input checks, complex promotion and sparse products live in `arithmetic/src/` alongside the factory scope. Vector transforms remain in `functions/src/shared/`. Relative imports use `.js`.

### `@danielsimonjr/mathts-core` Exports

Three main systems:

- **Numeric types**: `Complex`, `Fraction`, `BigNumber` with type guards and constants
- **typed-function integration**: `mathTyped` instance, `createMathTSTyped()`, `TypeRegistry`, type test functions (`isNumber`, `isComplex`, `isMatrix`, etc.)
- **Factory pattern**: `FunctionRegistry`, `createFactory()`, `registry`, `math` singleton, `DEFAULT_CONFIG`

**JSON type key (#1800).** Native `toJSON()` writes `{ mathts: 'Complex', ... }`; mathjs writes the same shape under `mathjs`. The key names live only in `core/src/types/json-tag.ts` (on `/internal`): a `toJSON()` builds its result with `jsonTagged(type, fields)`, and a reader takes the type from `readJsonTypeTag(value)`, which accepts both keys. Do not write the literal key in a package. compat calls `setJsonTypeKey('mathjs')` when it loads (`compat/src/serialization/serialization.ts`), because it shares the native classes and its output must equal that of mathjs; the write key is therefore one setting for the process. A native test that asserts the `mathts` key must not import compat.

### Matrix Backends

`@danielsimonjr/mathts-matrix` uses `BackendManager` for **JS and WASM** selection (GPU is not registered there):

- **JSBackend** - Pure TypeScript (default, always available)
- **WASMBackend** - AssemblyScript (source: `assembly/src/`, binary `mathts-as.wasm`; the repo's one AS binary). **Reachable on the public API today:** SIMD matrix **multiply** via `backendManager.multiply`, `DenseMatrix.multiply` / `matrix.multiply` (Wave 0.1), flat `matmul` (Wave 0.2), matrix `pow`, and `Tensor.matMul` (from **13,824** flops, `rows(A)·cols(A)·cols(B)`, set in `matrix/src/backends/config.ts` `DEFAULT_CONFIG` from two benchmark runs and derived into `BackendManager`; a direct `wasmBackend.multiply` uses the same flop gate; `BackendManager.selectBackend` returns JS while the WASM module is not loaded or `isDeterministic()` is on; the module loads only with `await backendManager.initialize()`, not with `functions`' `loadWasm()`). Public `lu`/`qr`/`cholesky` stay on **JS** (no benchmark wired those paths). `WASMBackend` still exposes dense LU/QR/Cholesky/inverse/determinant for direct callers and tests. Element-wise ops, transpose, reductions, `eig`, and `svd` run on **JS** — measured 0.2–6× _slower_ on WASM (memory-bound, or scalar iterative kernels); eig/svd AS kernels were deleted (see CHANGELOG / `tools/benchmark/`). Falls back to JS when no AS binary has been built. (FFT/signal WASM is a separate `functions/src/wasm/signal/` path, not this backend.)
- **GPUBackend** - WebGPU compute shaders. `BackendManager` does not register `'gpu'` (only JS + WASM). Explicit `gpuMatmul` / `gpuMatrixBackend` is its own opt-in (no `enableGpu()`); implicit fused GPU paths use `enableGpu()` and `GPU_MIN_ELEMENTS` (65,536), GPU FFT at 262,144. Foundation (`GPUContext`, `BufferPool`, `detect`, `ShaderManager`) lives in `@danielsimonjr/mathts-gpu`; matrix keeps domain kernels (`BUILTIN_SHADERS`).

### `@danielsimonjr/mathts-compat` Pattern

Provides mathjs-compatible API via shims:

```typescript
import { create, all } from '@danielsimonjr/mathts-compat';
const math = create(all);
math.add(1, 2); // delegates to @danielsimonjr/mathts-core types + operations
```

**Conflict-resistant export surface.** `compat/src/index.ts` is wiring only: the big
function re-export list lives in `compat/src/factories/function-reexports.ts` (one name per
line, sorted — insert a new function at its sorted position), and the
default-instance and named parity wrappers live in
`compat/src/factories/named-instance-exports.ts` (add a new wrapper group as its own file
and re-export it from `index.ts`). Parallel PRs that each add an export used to
conflict on the shared `index.ts` lines. `compat/tests/parity/known-gaps/` holds
one JSON file per issue group (`known-gaps/index.ts` merges them) for the same
reason: append gap labels only to the issue's own file. The surface is pinned by
`tools/test/export-lock.json`, the packed-consumer checks and the parity harness.

**Error mapping lives in one module (#1799).** The native packages throw the
canonical classes of `core/src/error/` (`ParseError` from the expression parser,
`NumericError` for a singular matrix or no convergence, `DomainError`); mathjs
15.3.0 throws a plain `SyntaxError` (with `char`) or `Error` with the same
message. `compat/src/errors/error-mapping.ts` is the only place that makes that
translation (`toMathjsError`, keyed by the error `code`; a new `ErrorCode` does
not compile until it has an entry there). It is applied in three places:
`runBound` and the `parse` proxy of `instance-api.ts` (every expression entry
point of an instance), `applyMathjsErrorBoundaries` in `create` (the instance
functions named in `MATHJS_ERROR_BOUNDARY_NAMES`), and
`error-boundary-exports.ts` plus the `withMathjsErrors(...)` calls at the named
adapters (the named exports). When a native function that mathjs also has starts
to throw a framework class, add its name to `MATHJS_ERROR_BOUNDARY_NAMES`, move
its named export to `error-boundary-exports.ts`, and add an oracle row to
`compat/tests/errors/error-mapping-1799.test.ts`. Do not put a mathjs class or text in
`core`, and do not translate an error anywhere else in compat.

### Workbook Runtime

Headless runtime for YAML notebooks (`.mtsw` files). Code/test cells evaluate
**MathTS expressions** via the sandboxed engine (not TypeScript); a GUI is a
separate future project. Key source files in `workbook/src/`:

- `types.ts` - `Workbook`, `Cell`, `DependencyGraph`, `CellResult`, `RunResult`
- `parser.ts` - `.mtsw` → `Workbook` (validates ids/types/deps); `serializeWorkbook` (round-trip serialize, commit `9d978f5`) + `importWorkbook`
- `yaml-safe.ts` - shared hardened YAML parse (core schema, merges off) + prototype-pollution guard, used by parser and data cells
- `graph.ts` - dependency resolution, topological sort, cycle detection, `toMermaid`
- `executor.ts` - `WorkbookExecutor`: `runCell`/`runAll` (event stream, throws on error) and `runReport` (continue-on-error, structured report); `test` cells are boolean assertions
- `formatter.ts` - `formatResult` (crash-proof rendering of cell results)
- `cli.ts` - `mtsw` CLI (`run`/`validate`/`graph`); handlers return `{stdout,stderr,exitCode}`

## Testing

**Framework**: Vitest. Root `vitest.config.ts` aggregates all test paths. Individual packages also have their own `vitest.config.ts`.

**Test file locations** (all use `*.test.ts` convention):

- `core/tests/` - type system, factory, typed-function
- `matrix/tests/` - DenseMatrix, SparseMatrix, backends (JS, WASM, GPU), SVD/eig decompositions
- `tensor/tests/` - rank-N Tensor construction and ops
- `autograd/tests/` - forward-mode DualTensor, reverse-mode Tape/TapedTensor
- `arithmetic/tests/` - standalone typed arithmetic and factory integration
- `functions/tests/` - arithmetic identity, signal processing (FFT, convolution), parallel ops, WASM SHA-384 integrity
- `parallel/tests/` - ComputePool, chunking, threshold strategies, elementwise/matmul, WorkerPool timeout
- `compat/tests/` - compatibility layer
- `expression/tests/` - compile, evaluate, `sandbox/sandbox.test.ts` (regression guard for safe-access)
- `workbook/tests/` - executor, graph, parser
- `assembly/tests/run.js` - node + `--experimental-wasm-simd` runner (not vitest)
- `typed-function/tests/`, `parallel/tests/workerpool/`
- `tests/integration/` - cross-package instance and function tests
- `tests/wasm/` - cross-package WASM integration tests (run via `npm run test:wasm:integration`)

**Gotcha**: Always `import { describe, it, expect } from 'vitest'` explicitly in test files. The `globals` setting is inconsistent across package configs.

**CI test tiers.** The `Detect changes` step (`.github/actions/detect-changes`) gives each job a `full_suite` value.

- **Full tier**: every test file on Node 22 and Node 24 (`node tools/test/run-vitest-node.mjs`), and the Coverage run with the skip budget and the coverage floors. It runs on a push to `main`, on the nightly run, on a manual run, on the release pull request (`changeset-release/main`), and on a pull request that changes a path of the `full-suite-paths` input (lockfile, a `package.json`, a tsconfig, a vitest or tsdown config, `turbo.json`, `.github/`, `tools/`, `assembly/`).
- **Test lanes** (`tools/test/plan-node-test-lanes.mjs` plans them): the full tier splits the Node tests of each Node version over ten jobs (four `functions` shards, four `compat` shards, `large-packages` for `core`, `matrix`, `expression` and `statistics`, and `others`), and `Test (22.x)` / `Test (24.x)` pass only when all ten pass. The coverage run has three compat shards, four `functions` shards (`vitest --shard`) and one job for the other packages; the `Coverage` job merges them (`tools/test/merge-package-coverage.mjs`, `compat/scripts/test-runner/merge-coverage-shards.mjs`) before the skip budget and the floors. A lost lane or shard fails the run. `RUN_VITEST_NODE_LANE=<lane>` runs one lane locally.
- **Runner selection**: the `CI_RUNNER` repository variable names the runner label of the Linux jobs. When the variable is unset, the jobs use `ubuntu-latest`. Pull requests from forks, wall-clock benchmarks, workbook, packaging, site, release and publish jobs use GitHub-hosted runners. `Compile & Lint` is a rollup of six jobs: the development build, the repository checks, and the package comparison, site, production and consumer checks, which reuse the archived development build. A self-hosted runner keeps its npm cache, so do not set `npm_config_prefer_offline` in a job that can run there.
- **Fast tier**: every other pull request. Test (22.x) runs `node tools/test/run-vitest-node.mjs --changed <base>`: the test files that the changes affect. Test (24.x) builds and runs the dist smoke test. Coverage ends after the `Detect changes` step. Compile & Lint, Browser and Benchmark baseline do not change.
- **Non-code tier** (`non_code`): a pull request whose every changed path is documentation (Markdown anywhere, or a `docs/` asset `.html`, `.mermaid`, `.mtsw`, `.csv`, `.tsv` or `.txt`; not `.json`, which gates and tests read, and not scripts), inert repository metadata (`.claude/`, `.vscode/`, `.gitignore`, `.gitattributes`, `.editorconfig`, `.dropboxignore`, `LICENSE*`, `CODEOWNERS`; the list is `INERT_PATHS` in `tools/ci/classify-pr-changes.mjs`), or tooling under `tools/` except `tools/ci/` (`isToolsTrackPath`). No build, typecheck, test, coverage, browser or benchmark step runs; the changelog-fragment, format and architecture-docs checks still do. Test (22.x) builds and runs the documentation gates (`tools/ci/run-docs-only-tests.mjs`) when a documentation file or a tool file outside `changelog-fragments/` and `.changeset/` changed (`docs_gates`): there the runner adds the node test of every changed tool file (the changed `*.test.mjs` itself, or the sibling test with the same stem in the module's folder or in `tools/test/`) plus scoped prettier and oxlint passes over the changed `tools/` files, and falls back to every `tools/test/*.test.mjs` node test when the changed-file list is unreadable. `tools/ci/**`, src, package manifests, lockfiles, configs, `.github/` and `assembly/` stay code. Lint and format configuration is not inert. A path joins the list only when no CI step reads it.
- The fast tier does not select a test that reads another package through its built `dist`. A change in `functions` does not select the `compat` suite. The full tier on `main` runs it after the merge, so read the CI result of `main` after a merge.
- A bot pushes the release branch, and such a push starts no workflow. Start the full tier on it by hand: `gh workflow run ci.yml --ref changeset-release/main`.
- To run the full tier on another branch, use the same command with that branch.

**CI gates beyond pass/fail** (each runs locally with `node`, never `bun run`):

- **Skip budget** (`node tools/test/check-skip-budget.mjs test-output.log`, after `bun run test:coverage 2>&1 | tee test-output.log` — the Coverage job's single run; the parser also still reads a plain `bun run test` log): fails when any suite skips more tests than `tools/test/skip-baseline.json` allows, skips fewer (lower the baseline in the same change), or prints no summary. Nine WASM-tier suites once skipped on every machine for months, 57 tests, while every gate stayed green. Turbo labels task output differently on GitHub Actions (no `pkg:test:` line prefixes; each task wrapped in `::group::@scope/pkg:test` … `::endgroup::`, and a live `bun test` nests a group per test file inside it), so the parser reads both, tracking groups as a stack; `node --test tools/test/check-skip-budget.test.mjs` pins them. To reproduce CI's log locally run `TURBO_FORCE=true GITHUB_ACTIONS=true bun run test:coverage`: without `TURBO_FORCE`, cache hits replay output recorded outside GitHub Actions, which has no nested groups.
- **compat test batches** (`compat/scripts/test-runner/bun-test.mjs`, the `test` and `test:coverage` scripts of compat): the runner puts the test files into batches and runs one `bun test --isolate` process per batch at the same time. `COMPAT_TEST_BATCHES` sets the number of batches (default in `compat/scripts/test-runner/bun-test-batches.mjs`; 1 gives one process; a value that is not an integer from 1 to 64 fails the run). The plan is longest-weight-first over `compat/scripts/test-runner/bun-test-weights.json` (a file that the list does not name has weight 1), so a slow file gets a batch with fewer other files. `tests/dispatch/unary-and-numeric/unary-fast-path.test.ts` always has its own process, because its `mock.module` must install before the shims load. The runner prints the full output of each process in batch order, then one line with the summed counts, so the skip-budget parser reads every summary. With `--coverage`, each batch writes its own lcov report and `compat/scripts/test-runner/lcov-merge.mjs` merges them into `compat/coverage/lcov.info` (it sums DA hits and computes LF and LH again); the runner then deletes the batch reports, because Codecov reads every lcov file in the checkout. `node --test compat/scripts/test-runner/bun-test-batches.test.mjs compat/scripts/test-runner/lcov-merge.test.mjs` pins the plan, the configuration and the merge.
- **Dist browser safety** (the second half of `node tools/test/smoke-dist-node.mjs`, after `bun run build`): follows each package's built `.` entry through its static relative imports and fails on any Node builtin (`node:module`, `fs`, ...). A browser bundler stubs a builtin and the stub throws on first use, so one such import breaks every page that loads the package. tsdown adds `import { createRequire } from "node:module"` to a bundle whose source calls `require(...)` in an ES module, and `tsup` did not; the worker pool (then `packages/workerpool`) carried it until `getCapabilities` read `os` through `process.getBuiltinModule`. The scan skips the Node runtimes (`NODE_RUNTIME_PACKAGES` in `tools/query-dependency-graph/query-dependency-graph.mjs`, the list that `check:browser-safety` uses), ignores `import()` and ignores files that the entry does not reach (`plot`'s `./render`). Its scanner is pinned by `node --test tools/test/dist-node-imports.test.mjs`.
- **G17 type fixtures** (the last two `tsc -p` runs of the `typecheck` script of `functions`, so a step of `bun run typecheck` in the Compile & Lint job): `tsc` compiles each config of `functions/tests/type-consumer-g17` (NodeNext and Node16) with `skipLibCheck: false`. The fixtures read the built `.d.ts` of ten packages, and `functions#typecheck` waits for the ten builds (`node tools/test/check-typecheck-graph.mjs` derives the edges from the fixture `paths`). The check is not a vitest test. A tsc child in the vitest pool shares the cores of the 48 package processes of `bun run test`, and a wall-clock limit on it measures that contention. A turbo task has no wall-clock limit, and its result is cached with the hashes of the ten builds. The verdict of tsc does not depend on the runtime that runs it. `functions/tsconfig.test.json` also compiles the fixture files, with `skipLibCheck: true`.
- **Consumer type check** (`node tools/test/consumer-typecheck.mjs [--module-resolution=NodeNext] [--skip-build]`): packs every public package, installs the tarballs into a fresh project, type-checks every entry point with `skipLibCheck: false`, asserts that each runtime-function export is callable in its `.d.ts` (about 2,300), then `require()` and `import()` loads every entry, bundles every browser-facing entry with `esbuild --platform=browser` (no Node builtin may remain), and type-checks and runs every tagged README fence (`node`, `browser`, `example`; policy in `tools/test/consumer-entries.json`). `consumer-typecheck-no-node.mjs` compiles every package with no `@types/node`, DOM or WebGPU lib. `node --test tools/test/packed-consumer.test.mjs` replays the dogfood issues. Packages need Node >= 22.12. It also checks that the shipped `mathts-as.wasm` is present, valid, and matches its SHA-384 manifest. Workspace typechecks use source files. The consumer checks also validate emitted declarations, including imports from the typed-function workspace. The vendor shim in `typed-function/src/typed-function.d.ts` applies only to the bundled dispatcher.

**Wall-clock perf gates** (`node tools/test/run-wall-clock-gates.mjs`, a step of the Benchmark baseline job; run it with plain `node`, because under `bun run` the name `node` resolves to Bun): `tools/test/wall-clock-gates.json` lists the gates with their limits and round counts (`PERF_GATE_CONFIG` selects another list; an unknown key or a bad value in the list is an error). A gate times a baseline function and a candidate function in one Node process, in interleaved ABBA rounds, and decides on the median of the per-round ratios. The gate fails early when the lower confidence bound (sign test, 99%) of the median reaches the limit. The gate passes when the upper bound is below the limit. While the interval holds the limit, the gate takes more rounds, up to `maxRounds`; at the cap the median decides, and the gate fails when the median is at or above the limit. So no verdict rests on a sample whose noise is as large as its margin, and a correct build, far below its limit, does not fail from noise. Rounds inside one process share its JIT and heap state, so they cannot show the noise between processes. A gate whose noise lies there (`compat-add`, #2757) sets `initialProcesses` (at least 8), `blockProcesses` and `maxProcesses` in the list: the runner then starts its script in that many fresh processes, in blocks, and applies the same rule to the median ratio of each process (`processDecision`); its line shows the processes and the ratio of each. A gate without these keys runs in one process. A gate script gives each arm its own loop, with varying arguments and every result consumed: one loop or closure shared by both arms has a call site that sees both, and the ratio then measures V8's compile state of that site (the old `compat-add` and `dense-add`/`dense-multiply` scripts). Each result line shows the headroom (limit / median): a gate cannot see a regression smaller than its headroom. The gates run on one Node (22, set up in the job); the Test matrix checks correctness only. The wall-clock bounds live only in the gate list, not in a vitest or `bun test` file. `bun run test` runs about 48 package processes at once, and they share the two cores of the runner with the gate. Where a deterministic proxy exists, the suite uses it (a spy on `DenseMatrix.prototype`, an operation counter). Self-test (same job, before the gates): `node --test tools/test/wall-clock-perf-gate.test.mjs` first measures each gate's real ratio. The self-test then runs each gate with `PERF_GATE_CANDIDATE_TIME_SCALE` set to 3 x limit / that ratio (at least 3, or the gate's `selfTestScale` as a floor), and the gate must fail. A fixed factor stops failing when the candidate gets faster. `PERF_GATE_AA=1` times the baseline function as both arms: every gate must measure a ratio of about 1, and a gate with a limit above 1 must pass. A replicated gate also runs both checks through the runner, across processes. Every gate process starts through `tools/test/perf-gate-spawn.mjs`. Each such process has `--expose-gc`, no V8 coverage and no `VITEST_*` variables. An empty `NODE_V8_COVERAGE` switches off coverage. An empty value is necessary because Node adds the parent's value to a child whose `env` lacks that key, so deleting the key does nothing. A gate with `gcBetween: true` throws when `gc` is not exposed. To add a gate, add a script that calls `wallClockAbGate` and `reportGate`, and add its entry to the list.

**Generator tests** (`bun run docs:deps:test`, a step of the Compile & Lint job): the six `node:test` files in `tools/create-dependency-graph/` run under `bun test`. `check-duplicates.test.mjs` and `gen-duplicate-baseline.test.mjs` pin the instruction that `check:duplicates:fast` and the baseline generator print when its report is missing. `enumeration-order.test.mjs` runs the generator on a fixture monorepo with every `readdirSync` result reversed and needs byte-equal reports, so a directory walk that skips the sort fails it. Run the script after any edit to the generator.

**Release script tests** (`node --test tools/test/ensure-package-releases.test.mjs`, the last step of the Compile & Lint job, after a Node 22 setup because changesets CLI v3 needs Node 22.11 or later): each test builds a throwaway git repo with a bare `origin` and runs the real `ensure-package-releases.sh` with the pinned changesets CLI. Only `bunx` and `gh` are shims, and "nothing was pushed" is read from the refs of the bare `origin`. The tests pin seven facts: a push with a pending changeset, when every current version is already tagged, creates no tag and no release; the version commit is tagged once and its release opens once; a version commit that still carries a pending changeset is tagged all the same; a version that an earlier run never tagged goes on the commit that set it; a working tree with uncommitted versions is refused; a new tag whose version its commit does not hold stops the script before any push; and `release.yml` runs the tag step before the changesets action.

**Tool tests** (`bun run docs:graph:test`, `bun run docs:roadmap-check:test`, `node --test tools/test/dist-node-imports.test.mjs`, `node --test tools/test/dist-freshness.test.mjs`, `node --test tools/test/ci-step.test.mjs`, `node --test tools/test/packaging-gates.test.mjs`, `node --test tools/test/bun-audit-retry.test.mjs`, `node --test tools/test/ab-harness.test.mjs`, `node --test tools/test/scalar-search-harness.test.mjs`, `node --test tools/test/gen-benchmark-results.test.mjs`, `node --test tools/test/gen-kernels.test.mjs`, `node --expose-gc --allow-natives-syntax --max-semi-space-size=1 tools/test/kernels-alloc.test.mjs`, `node compat/scripts/generators/gen-parity-names.mjs --check`, `node compat/scripts/generators/gen-internal-names.mjs --check` and `node --allow-natives-syntax tools/test/compat-fast-instance.test.mjs`, steps of the Compile & Lint job): the `node:test` files of the query tool (the helpers behind `check:browser-safety`), of the roadmap checker, of the dist builtin scanner that `smoke-dist-node.mjs` uses, of the docs dist-freshness preflight, of the ci.yml step finder that the vitest pins use (`tools/test/ci-step.mjs`), of the packaging checks that start heavy children (`npm pack` of every public package, the `evaluate` bundle sizes, the README stats; after the development build, #1185), of the CI `bun audit` retry helper, of the Phase 7 A/B harness (`tools/benchmark/ab/`: result equality `same.mjs`, the gate arithmetic `gate.mjs`), of the generator of `docs/BENCHMARK_RESULTS.md` (`tools/benchmark/wasm/gen-benchmark-results.mjs`: the document must equal its render of `docs/benchmarks/wasm-public-call.json`, so a measured cell cannot be typed by hand), and of the fixed-size kernels: the generator `functions/scripts/gen-kernels.mjs` (`--check` fails when `functions/src/geometry/kernels.generated.ts` differs from the generator output; edit the generator and run it, never the generated file) and the zero-allocation test, which imports `functions/dist` and counts GC entries during 1e6 calls per kernel against an allocating positive control. The compat parity-name generator `compat/scripts/generators/gen-parity-names.mjs` writes `compat/src/parity/parity-names.generated.ts` (the own keys of the mathjs `create(all)` of the mathjs devDependency) and `--check` fails when the file differs. The internal-name generator `compat/scripts/generators/gen-internal-names.mjs` writes `compat/src/instance/internal-names.generated.ts` (the `factory_*` and ALL_CAPS names of the built functions namespace that are not mathjs names, minus `EARTH_RADIUS_KM`; #1216). compat `create`, the compat expression scope and the `MathInstance` type hide these names, so a new internal export fails its `--check` until the file is regenerated. The fast-instance test imports `compat/dist` and pins `%HasFastProperties` on the compat instance and on each prototype level, and the size cap `PROTOTYPE_LEVEL_CAP` of `compat/src/instance/instance-layout.ts` (#1200: V8 keeps an object fast only up to 1020 own properties). The first two run under `bun test` through their root scripts. The others are direct `node` calls, because inside a package script with `[run] bun = true` the name `node` resolves to Bun. Run the matching script after any edit to its tool.

## Security Invariants (do not regress)

Three hard rules from the 2026-05-01 security release. Future edits must preserve them.

- **WASM SHA-384 manifest verification.** The canonical hash-and-compare logic (`sha384OfBuffer` / `verifyWasmIntegrity`) lives in **`core/src/platform/wasm-loader.ts`** (exported via `@danielsimonjr/mathts-core/internal`; consolidated there 2026-07-18 — was duplicated in functions + matrix). Matrix calls the verifier in `WASMBackend.loadAsModule`. The functions `WasmLoader` calls into **`WasmModuleLoader`** (`precompile`, `loadNodeWasm`, `loadBrowserWasm`), which hash the `.wasm` buffer and compare to `wasm-manifest.json` (generated by `tools/generate-wasm-manifest.mjs`) before compile/instantiate. Do not bypass, weaken to a non-cryptographic check, or skip on streaming compile paths. Regression covered by `functions/tests/security/wasm-integrity.test.ts` and `matrix/tests/security/wasm-integrity.test.ts`.
- **Expression sandbox helpers are mandatory.** Any property/method access in `expression/src/` must route through `getSafeProperty` / `setSafeProperty` / `getSafeMethod` from `expression/src/sandbox/customs.ts`. Dozens of references across compiler, nodes, and accessors (grep those names under `expression/src/`). Direct `obj[name]` access is a sandbox bypass — see `expression/tests/sandbox/sandbox.test.ts`.
- **WorkerPool timeout is opt-in but supported.** `parallel/src/WorkerPool.ts#execute()` accepts `timeoutMs` and terminates + replaces hung workers. Don't remove the timeout/replacement plumbing when refactoring pool code.

## TypeScript Configuration

- `tsconfig.base.json`: strict mode, ES2022 target, ESNext modules, bundler resolution
- Each package extends the base config
- **All packages compile under `strict: true`** (as of 2026-06-27 — `functions` and `expression` were the last holdouts; no package overrides `strict` to `false`).
- **No package relaxes `noUnusedLocals` / `noUnusedParameters` / `noImplicitReturns` / `noFallthroughCasesInSwitch`** either (as of 2026-06-27 — `functions` and `expression` were the last holdouts here too); all four inherit base's `true`. Note: TypeScript (unlike ESLint) does **not** honor `// falls through` comments — switch fallthrough is only allowed from an _empty_ case clause.
- **Lint: oxlint, repo-wide ZERO, warnings included** (`bun run lint` = `oxlint --deny-warnings .`, config `.oxlintrc.json`; ESLint and typescript-eslint are gone from the tree). The 2026-06-28 ESLint campaign replaced ~3,500 `no-explicit-any` with real types (unions / generics / `unknown`+narrow). After the move to oxlint, 38 warnings accumulated unseen because plain `oxlint` exits 0 on warnings; they were fixed 2026-09-25 and `--deny-warnings` now keeps it at zero. No `@ts-nocheck`, no blanket suppressions; a justified one-line exception is `// eslint-disable-next-line <rule> -- <reason>` (oxlint honours it). Two documented ignore groups in `.oxlintrc.json` (NOT impl code): **(1)** AssemblyScript source under `assembly/src/` (the `algebra`/`ops`/`env`/`types` dirs + top-level `*.ts`) — compiled + type-checked by `asc` (`bun run build:wasm`), exercised by `bun run test:wasm`; its `@inline`/`@operator` decorators and `i32`/`f64`/`usize` value types are not TypeScript. **(2)** `**/*.d.ts` ambient declaration files (type-only, tsc-checked). Test files are linted everywhere and **type-checked in every TypeScript package** (26 of 27; `assembly` is AssemblyScript, tested by `tests/run.js`): each has a `tsconfig.test.json` (`noEmit`), and its `typecheck` script is `tsc --noEmit && tsc -p tsconfig.test.json` (`functions` adds the two G17 fixture runs). Typed functions return `unknown` by design, so tests narrow results at the point of use (`as number[]`); a cast to pass a deliberately partial mock sits at one commented choke point per file. Turning it on (2026-09-25) found public typing bugs that a source-only check cannot see, because a test is the first caller: `BigNumberValue` accepted no real BigNumber, compat's `Chain` could not chain, `MathJSConfig` hid `relTol`/`absTol`, `createSafeConversion` rejected typed constructors, 131 `functions` exports were not callable, seven expression node classes lacked the base `Node` members, `parse('x')` returned a union, the hypothesis tests returned an unnarrowable union without `bootstrap`, `solveODE`/`freqz`/`zpk2tf` were published as `any`, and the unit-valued physical constants were typed as a one-field stub. All are fixed; `tools/test/consumer-typecheck.mjs` now asserts that every runtime-function export is callable in the packed `.d.ts`.
- Import extensions must be `.js` (ESM resolution) — **exception**: `tensor/src/` uses bare relative imports (`from './Tensor'`); tsdown bundles it before runtime so the rule isn't enforced there. Match existing style per package.

## Code Style

- Files: `kebab-case.ts`, Classes: `PascalCase`, Functions/Variables: `camelCase`, Constants: `UPPER_SNAKE_CASE`
- Commit messages: Conventional Commits (`feat(matrix):`, `fix(workbook):`, etc.)
- Pre-commit hook (husky + lint-staged): when a `.ts` file, the coverage policy, the duplicate baseline or the duplicate allowlist is staged, it runs `docs:deps` and `check:duplicates:fast` first (the cross-package duplicate-symbol gate — fails the commit on any NEW `TRUE_DUPLICATE` beyond `docs/Architecture/duplicate-baseline.json`; see Tools → CDG), and lint-staged (`oxlint --fix` + `prettier --write` on staged files) last

## Syncing from mathjs

**The `.ts→.ts` sync model is dead — do not try to re-sync.** Historically the `functions/` package was bulk-copied from the mathjs fork by `~/.claude/scripts/sync_mathjs_to_mathts.py` (copy `.ts` category/support dirs + standalone files, rewrite import depth/extensions). That script is now **moot**: upstream mathjs performed a TS-split at commit `e62bcd749` (2026-04-10) removing all `.ts` files, so the last real sync was `55dea0d71` (2026-04-02) and nothing further can be pulled as TypeScript. The script file still exists on the maintainer's machine but **should not be run** — running it would do nothing useful and could resurrect deleted dead code.

What this means for the codebase today:

- The **valuable** synced code has been **activated** — wired into the live graph via `functions/src/factories/index.ts` (reachable from `functions/src/index.ts`). That is now first-class active code; edit it like any other source.
- The **dead** synced remnant (unexported AND unreachable AND untested) was **deleted on 2026-06-27**: 455 files / ~58.6k LOC across `functions/` + `core/` (the bulk being the dead `functions/src/expression/` mirror). See "Code in `functions/`" above.
- Future upstream additions require manual JS→TS porting, not syncing — the porting workspace lives in `tools/mathjs-port/` (one-off scaffolding/drafts; not a workspace member, not part of the build).

The **active graph** (everything reachable from each package's `src/index.ts`) is type-clean: `bun run typecheck` reports 0 errors (61/61 tasks: the 30 typecheck tasks that have a script and the 31 builds they wait for, `@danielsimonjr/mathts-wasm#build` among them), and `functions` emits its published `.d.ts` tree via `tsc -p tsconfig.dts.json`. All packages compile under `strict: true` (see the functions-layer note above for the 2026-06-27 strict-flip root cause).

## Known Issues

- **Bun `--tsconfig-override` prints a spurious internal error.** `docs:functions` / `docs:functions:check` run Bun with `--tsconfig-override=tsconfig.base.json` so the tool imports each package's built `dist` instead of the root `paths` (`src`). Bun 1.4.2 honours the override but prints `Internal error: directory mismatch for directory ".../tsconfig.base.json", fd 3. You don't need to do anything, but this indicates a bug.` for ANY file path passed to it (measured: repo file, `./` prefix, absolute path, a `tsconfig.json` elsewhere). Harmless upstream Bun bug; the check's exit code and output are unaffected.
- **`bun install --frozen-lockfile` does not detect a lock that violates its own `overrides`.** The committed lock resolved `esbuild@0.27.7` under `overrides: { esbuild: ^0.28.1 }` for weeks, keeping an esbuild dev-server advisory (low) open while CI stayed green. After editing `overrides`, re-resolve the affected package with `bun update <pkg>`, and run `bun audit` without `--audit-level`: CI's high+ floor cannot see a low. The `esbuild` override is gone: `tsup` was its only consumer, and tsdown bundles with rolldown. `esbuild` is a root `devDependency` (`^0.28.1`) because `tools/benchmark/wasm/run-node.mjs` imports it and `bench:backends:build` runs it; without the entry the lock holds no esbuild and `run-node.mjs` fails with `ERR_MODULE_NOT_FOUND`.
- **The build requires the AS binary; the runtime does not.** `bun run build` compiles `assembly/` first (turbo.json orders `matrix#build` and `functions#build` after `@danielsimonjr/mathts-wasm#build`) and both `copy-wasm.mjs` scripts fail when the binary is missing. Before 2026-09-25 they warned and exited 0 with no ordering edge, so the copy raced `asc` and Turbo cached a wasm-less `dist` that it replayed even after the wasm existed: a cold `bun install && bun run build && bun run test` failed `wasm-resolve.test.ts`. At runtime, consumers still fall back to pure JS when the binary cannot be loaded.
- **`functions`' WASM tier is opt-in and follows a measured dispatch policy.** Nothing loads the AS binary until the consumer calls `await loadWasm()` (exported; `isWasmLoaded()` reports it). Once loaded, each bridge still consults `functions/src/wasm/policy.ts` (`wasmPolicyAllows(kernel, n)`), keyed by AS export name: a kernel dispatches only in the size band where `tools/benchmark/wasm/opt-in.bench.ts` measured the public call faster in two Node runs (2026-09-26). That is the fused chain, the three least-squares fits, `abs`/`log10`/`sin`/`log1p`/`cos`/`atanh`/`log`/`sec` in bands, and `lgamma` from 131,072 and `sort_f64` from 1M. Every other kernel keeps its JS path, because WASM measured slower (welch/bartlett PSD 4.0-4.6x, resultant/discriminant and Newton/Lagrange about 4x, chirp-Z 3.3x, bitwise 2.4-3.3x, polymul 2.7x, ...). To change an entry, re-run the benchmark twice (`node tools/benchmark/wasm/run-node.mjs opt-in`) and cite both runs in the comment. Tests that prove a kernel itself opt in with `overrideWasmPolicy({ '*': { min: 0 } })`, so they keep exercising it. `applyWindowDispatch`, `rankF64Dispatch` and `shapiroWilkTest`'s WASM sort (n is capped at 5,000, and the threshold is 16,384) are unreachable from the public API.
- **The AS binary's stub runtime never frees; keep module state off its heap.** `--runtime stub` is a bump allocator, and `__unpin` does nothing, so every `__new` is permanent. The `functions` bridges call the binary's `heap_reset` (`assembly/src/heap.ts`) after each managed call. That is safe only because no AS module state lives on the heap (every module-level binding is a scalar: a constant, or the abort record of `assembly/src/abort.ts`, which holds two pointers to static strings, a line, a column and a flag), so a heap-allocated global would be silently overwritten. `matrix` does not reset: it pools its buffers, and its decomposition kernels work in caller-provided scratch (`matrix_qr_decompose`'s `v_work`, `matrix_inverse`'s `work` of n·n + n). A kernel must not `new` scratch that a caller could pass. Before this was fixed (2026-09-26), 200 `welchPSD` calls grew memory by 403 MiB and 300 matrix LUs by 16 MiB; the regression tests are `functions/tests/wasm/wasm-heap-bounded.test.ts` and `matrix/tests/backends/wasm/wasm-memory-bounded.test.ts`.
- **`polynomialGCD` on non-integer inputs still uses floating-point Euclid.** Since 2026-09-25, inputs whose coefficients are all safe integers take an exact bigint primitive PRS (`polyGcdZ`); that fixed the measured failure (GCD of a degree-266 polynomial and a random integer cubic was wrong in 53/300 draws). Other inputs keep float Euclid, where `xⁿ mod b` is dominated by `λⁿ·b(x)/(x−λ)` (λ the largest root of `b`), so a coprime high-degree pair can still come back with a spurious low-degree factor. Scale rational coefficients to integers when exactness matters.
- **core's `deepMap` / `deepForEach` / `reduce` (`/internal`) are typed for flat arrays.** They take `T[] | Matrix<T>` with `T` tied to the callback's element type, but recurse into nested arrays, their normal input; `functions`' `sum`/`max` cast around it and tests use one commented cast. The honest signature is `NestedArray<T> | Matrix<T>` with a nested result type, which changes return types at ~40 import sites, so it is a follow-up rather than a drive-by.
- **The pre-commit `docs:functions` step reads each package's built `dist`.** It is build-free: it runs with `--tsconfig-override=tsconfig.base.json` so it imports the dist, not `src`. The generator refuses, before any docs write, when a `TARGETS` package has no dist entry, any non-`.d.ts` file under its `src/` is newer than that entry, or a value export in `src/index.ts` is missing from the dist namespace. The hook aborts (`sh -e`) before `git add docs/api docs/reference`. Rebuild (`bunx turbo build --filter=<package name>` or `bun run build`), then commit. CI is unchanged: `bun run build` already precedes `docs:functions:check`. Turbo cache hits stamp dist at restore time (after checkout), so that mtime gate does not false-positive on Compile; Test/Coverage do not run the check.
- **The same `docs:functions` step also rewrites `docs/api/{expression,workbook,plot}.md`.** `tests/integration/packaging-and-examples/export-index-completeness.test.ts` asserts those indexes against the package source barrels (`expression`/`workbook`/`plot` `src/index.ts`), not dist. A stale dist still produces an index that disagrees with the source barrels, so this test fails even when `functions`' completeness test does not.

## Tools

`tools/` contains standalone utility packages (not workspace members):

- `create-dependency-graph/` (**CDG**) - generates package dependency graphs (reachable vs dormant analysis; `npm run docs:deps`). _**CDG** and the legacy nickname **DGT** are shorthand for this same tool — prefer CDG._ Also emits the classification-aware **cross-package duplicate-symbol** report (`docs/Architecture/duplicate-symbols.{json,md}`, `detectDuplicateSymbols`): every own-defined export grouped by name across packages, tagged `TRUE_DUPLICATE` / `DISPATCH_VARIANT` / `ALIAS_DELEGATION` / `ALLOWLISTED` (allowlist: `tools/create-dependency-graph/duplicate-allowlist.json`, each entry carries a reason; intentional reimplementations are pinned by a parity/oracle test — see `feedback-allowlist-needs-parity-guard`). The 2026-07 dedup campaign drove `TRUE_DUPLICATE` **253 → 0**; the `check:duplicates`(`:fast`) gate (baseline `docs/Architecture/duplicate-baseline.json`) keeps it there by failing commits that add new duplicates. Also emits a **complete file census** (`docs/Architecture/FILE_INVENTORY.md` + `file-inventory.json`, `buildFileInventory`): EVERY tracked `.ts` in the repo — package `src/` + `tests/`, the repo-ROOT cross-package `tests/`, `tools/`, build/test `*.config.ts`, `examples/`, `docs/` — tagged `reachable`/`build-entry`/`test-only`/`orphan`/`test`/`tool`/`config`/`example` (inclusion over exclusion; no silent allowlist). None of these reports is committed (`.gitignore` names each of them): in a new checkout run `bun run build` and then `bun run docs:deps` (`build:wasm` alone is not enough, because the wasm-pairing probe reads `functions/dist/wasm/mathts-as.wasm`). This document states no file count, because the number moves with every added `.ts`: `bun run docs:deps` prints the census total, and `byArea.src` of `file-inventory.json` holds the `src/` files that match `dependency-graph.json` `statistics`. The **self-check gate** (`verifyFileCensus`) uses a MAXIMAL, location-agnostic repo walk (`walkRepoTsFiles`) as ground truth — deliberately BROADER than the census's enumerated discovery, so it catches a scoping gap the census would miss (a `.ts` in a new top-level dir), plus any `orphan`. It HARD-FAILS `npm run docs:deps` (non-zero exit) inside the regen path, and there's a standing no-regen gate `npm run check:file-census` (`--check-census`, like `check:duplicates:fast`) that fails if a `.ts` was added anywhere in the repo since the last `docs:deps`. (An earlier version scoped both census AND gate per-package, so the gate shared the census's blind spot and missed 11 repo-root tests — fixed by making the gate's walk maximal.) Build roots are detected from build-script strings AND, for config-driven `tsdown` (bare `tsdown` script), from `<pkg>/tsdown.config.ts`'s `entry:[…]` array (`bundlerConfigEntries`).
- `roadmap-check/` - advisory feature-lifecycle consistency gate (`npm run docs:roadmap-check`): verifies ROADMAP "Recently Shipped" `pkg@version` claims against the live npm registry + flags unchecked TODO items whose referenced file already exists. See `docs/FEATURE_WORKFLOW.md`.
- `query-dependency-graph/` (**QDG**) - query surface + derived reports over CDG's `dependency-graph.json` (no re-parse; the read-only consumer counterpart to `create-dependency-graph`). Emits `dependency-reverse.json` (reverse edges) + `node-safety.json` (node:-taint + browser-safety leaks) as part of `npm run docs:deps`. **Consult it before grepping for structure** (`npm run docs:graph -- <query>`):
  - `dependents <file>` — who imports this file (intra-package)
  - `symbol-users <symbol>` — who imports this symbol (any package, cross-package)
  - `is-public <pkg> <symbol>` — is it in the package's public export surface?
  - `node-safety [pkg]` — node:-using files reachable from a browser-safe `.` entry
  - `cycles` — circular dependencies
  - Gate: `npm run check:browser-safety` (exit 1 if plot's `.` entry reaches node: code).
- `compress-for-context/` - compresses files for LLM context windows; `-d` restores them (byte-identical at `light`/`medium`, after the documented lossy steps at `aggressive`)
- `chunking-for-files/` - splits large files into chunks that are verbatim slices; `merge` restores the file byte for byte
- Both round trips are pinned by `node --test tools/test/compress-for-context.test.mjs tools/test/chunking-for-files.test.mjs` (CI step "Context tool round-trip tests"). These two tools and `create-dependency-graph/` build a standalone executable with `npm run build:exe` (Windows) or `npm run build:exe:linux` in their folder (esbuild bundle to `dist/<tool>.cjs`, then pkg); see `tools/README.md`.
- `mathjs-port/` - one-off JS→TS porting scaffolding/drafts for pulling new upstream mathjs work now that the `.ts→.ts` sync model is dead (see "Syncing from mathjs"). Not a workspace member; not built.

## Versioning

Uses [Changesets](https://github.com/changesets/changesets) for version management. Config in `.changeset/config.json` with `"access": "public"`.

**Changelog fragments, not hand-edited `CHANGELOG.md`.** Every PR that changes release-relevant code adds one `changelog-fragments/YYYY-MM-DD-<slug>.md` file (one `### Added|Changed|Fixed|…` heading plus its bullets; format in `changelog-fragments/README.md`). Do not hand-edit the root `CHANGELOG.md` `[Unreleased]` section: its top line is where every parallel PR used to insert a bullet, so those edits conflict and force re-merges and full CI reruns. The version PR assembles the pending fragments into `CHANGELOG.md` newest first and deletes them (`bun run version-packages` runs `tools/release/assemble-changelog.mjs` after `changeset version`). The CI gate `tools/test/check-changelog-fragment.mjs` (Compile & Lint, pull_request only) requires a fragment for any PR whose changed files are not all docs-only (markdown, `docs/`, `.changeset/`, `changelog-fragments/`, `.github/`, repo metadata dotfiles); a direct `CHANGELOG.md` edit is still accepted while in-flight PRs transition, and the assembler leaves such edits in place. Package `CHANGELOG.md` files stay changeset-owned, as before.

Tagging, GitHub Releases, and npm publish do not run unless the repository Actions variable `RELEASES_ENABLED` is exactly the string `true` (unset means off). The Release workflow still opens or updates the “chore: release packages” version PR; leave that PR unmerged; do not set `RELEASES_ENABLED` as part of this work; do not tag or publish by hand. Re-enable tagging and publish by setting `RELEASES_ENABLED=true`; do not delete the workflows. `.github/workflows/publish.yml` checks the same variable on `workflow_call`, `workflow_dispatch`, and `release: published`.

Publishing is CI when releases are enabled. On every push to `main`, `.github/workflows/release.yml` first runs `.github/scripts/ensure-package-releases.sh`, which tags each current public package version that has no tag (`changeset git-tag`) and opens a GitHub Release for the tags it created. It then opens or updates the version PR, and — only when that push changed a `package.json` `"version"` field — calls `.github/workflows/publish.yml`. The tag step runs before the version PR step because `changeset git-tag` names a tag from the versions in the working tree and puts it on HEAD, and the changesets action leaves the next versions uncommitted there: a tag cut after it names a version that no commit holds yet. So a push with a pending changeset never tags the next version, and the push that merges the version PR tags the version commit. The script refuses to tag when a `package.json` differs from HEAD, puts each tag it creates on the commit that set its version, and fails before any push when `package.json` at a new tag's target does not hold the tag's version. A tag that already exists is never moved or checked against its target. The tag step runs first, so a failure in it (a `gh` or `git push` error, the refusal, the target check) skips the version PR step of that run, and "Re-run failed jobs" repeats both. A version commit whose run GitHub drops (one pending run is kept per concurrency group) is tagged by the next push, and the tag goes on the version commit; but that push changes no version, so it does not call Publish: run Publish from the Actions tab for that version. Publish also runs on `workflow_dispatch` and on `release: published` from a person. The pack job builds with `bun run build` and runs `changeset pack` (only a commit of the default branch). The publish job runs `npm publish` on those tarballs (skips versions already on npm, access from the plan, no `--provenance`). Auth is the repository secret `NPM`, passed as `NODE_AUTH_TOKEN` (`actions/setup-node` `registry-url`) only on the publish job. The secret is not named `NPM_TOKEN`. `id-token: write` is absent: with it set, changesets skipped an empty token, fell back to OIDC trusted publishing, and died `ENEEDAUTH`. Provenance needs that OIDC token, so it is omitted. Releases this workflow creates use `GITHUB_TOKEN`, and GitHub does not deliver those as `release` events, so Publish is a `workflow_call` in the same run rather than a listener on the event. Versions already on `main` are published by running Publish from the Actions tab.

## Turbo Caching

Turbo caches build/test outputs in `.turbo/cache/` (Turbo 2). `matrix#build` and `functions#build` also depend on `@danielsimonjr/mathts-wasm#build`, which orders them after `asc` and folds the wasm build's hash into theirs; a cache hit restores `assembly/build/` too. `typecheck` depends on **`["^build", "build"]`** as well: its tests import the package by name, which resolves to its own `dist/`, so the package's `build` must not clean `dist/` while its `tsc` reads it. `expression#typecheck` also waits for the `matrix` and `functions` builds, because its test tsconfig compiles `../functions/src`, which imports their built declarations. `functions#test`, `functions#test:coverage` and `functions#typecheck` also wait for the `compat`, `statistics` and `units` builds: the tests, the G17 type fixtures and the files of `tsconfig.test.json` import those packages, which depend on `functions`, so no `^build` edge orders their builds before the task, and a concurrent build rewrote `statistics/dist` while `tsc` read it. `expression#test` and `expression#test:coverage` wait for the `functions` build: three tests import it, and `expression` does not depend on it. `node tools/test/check-typecheck-graph.mjs` reads the resolved graph (`turbo run typecheck test test:coverage --dry=json`) and fails on a missing edge. It derives the builds that a test reads from the `tests/` folder, the `tsconfig.test.json` and the `vitest.config.ts` of each package. A failure names up to three files that read the build: a quoted specifier of a workspace package (`import`, `import()`, `require`, a tsconfig `paths` key) and a `<workspace dir>/dist` path. A relative string that resolves into the `src`, `dist` or `build` folder of another package is a read too, and it requires that package's build, whose closure holds the builds of its dependencies. The scan reads text, so a `dist` path that a test builds at run time from parts is not seen. The root `tests/` folder is not a task: `bun run test` runs `vitest run` on it after `turbo run test` has ended. `node --test tools/test/check-typecheck-graph.test.mjs` pins the checker; CI runs both. `test` and `test:coverage` depend on **`["^build", "build"]`** — a package's own `build` runs before its tests, so `dist/` artifacts (e.g. the co-located `mathts-as.wasm` that `matrix`/`functions` load) exist; without this, a cold `npm run test` fails the wasm-resolution guards (ENOENT on the un-built binary). Use `--force` to bypass cache when debugging stale results.

## Sprint Planning

Sprint JSON files (historical, all phases complete) are archived in `docs/archive/sprints/`: `PHASE_1_SPRINT_1_TODO.json` through `PHASE_6_SPRINT_28_TODO.json`. Architecture docs in `docs/Architecture/Workbook/`.
