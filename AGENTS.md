# AGENTS.md

> ACFS: v1 · Cross-agent operating guide for **MathTS**.
> Claude Code users: `CLAUDE.md` is auto-loaded and holds Claude-specific
> invariants + the full monorepo reference. This file is the tool-agnostic
> supplement — build/test rules, file boundaries, and a "where to find X" map.
> When they conflict, the more specific/recent source wins; report the conflict.

MathTS is a TypeScript rewrite of mathjs with WASM / WebGPU / WebWorker
acceleration, plus a reactive `.mtsw` Scientific Workbook. npm-workspaces
monorepo (32 packages) orchestrated by Turborepo. All packages are ESM-only,
target ES2022, bundle with `tsdown`, test with `vitest`. See `README.md` for the
human-facing overview.

---

## Build / Test / Verify (run from repo root)

| Task          | Command                                                  | Notes                                                                                                                                                |
| ------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Install       | `bun install`                                            | Bun is the package manager (`bun.lock`) and script runtime; Node is not needed for development                                                       |
| Build all     | `bun run build`                                          | turbo, respects dep graph                                                                                                                            |
| Typecheck all | `bun run typecheck`                                      | Turborepo runs **63 tasks** including builds. All must pass with zero errors.                                                                        |
| Test all      | `bun run test`                                           | turbo runs each package's own runner (`bun test`, or vitest in `functions`), then root vitest                                                        |
| Lint / format | `bun run lint` · `bun run format`                        | oxlint (`--deny-warnings`: a warning fails) + prettier                                                                                               |
| Coverage      | `bun run test:coverage`                                  | measurement scoped to an include-list in vitest.config.ts; now also runs the root vitest suites (same suites as `bun run test`, once, with coverage) |
| Pre-push gate | `bun run prepush`                                        | **required before every push**: lint + format:check + code-docs + bundle size report (build first — it reads `dist/`; size growth does not fail)     |
| One package   | `bunx turbo <task> --filter=@danielsimonjr/mathts-<pkg>` |                                                                                                                                                      |
| One test file | `bunx vitest run <path>`                                 | e.g. `core/tests/utils.test.ts`                                                                                                                      |
| WASM (AS)     | `bun run build:wasm`                                     | AssemblyScript — the **sole** WASM backend; `bun run build` runs it first, and fails without it                                                      |

Bun migration status / next phases: `docs/roadmap/BUN_MIGRATION.md`.

**Before claiming "done":** run `bun run typecheck` (must stay 0 errors) and the
affected package's tests. Don't bypass the pre-commit hook (`--no-verify`).
Run `bun run prepush` before every push (see the table above).

---

## functions/ is now a single active graph (the dormant layer was deleted)

There used to be a "two-layer" rule here (active vs. dormant). **It no longer
applies.** On 2026-06-27 the dormant layer — unexported, unreachable, untested
synced-mathjs code — was deleted (**455 files / ~58.6k LOC** across `functions/`

- `core/`, the bulk being the dead `functions/src/expression/` mirror). The
  `.ts→.ts` mathjs sync model that produced it is dead (upstream TS-split,
  2026-04-10).

What remains in `functions/src/` is **all reachable from
`functions/src/index.ts`** — one active graph:

- ✅ `typed/` (typed-dispatch impls)
- ✅ `cas/src/domain/` (from the repository root) holds the symbolic operations.
  The functions build compiles them once for both package roots.
- ✅ `factories/` — **activated** mathjs leaf factories, re-exported from
  `index.ts` (these import the surviving category dirs `algebra/`,
  `type/`, `utils/`, … — those are now ACTIVE, edit them normally)
- ✅ `wasm/` bridges (`*Dispatch`, `WasmLoader`, `integrity`) + the wired
  expression evaluator `factories/evaluate.ts` (`evaluate` / `compileExpr` /
  `parse`, backed by the `expression` package)

A few legacy synced files were intentionally KEPT because direct tests exercise
them: `signal/src/signal/transforms/fft.ts`, `signal/src/signal/correlation/conv.ts` and `core/src/decimal/engine/decimal.ts`.

> ⚠️ **There are THREE different `fft`s in this repo. Know which one you are touching.**
>
> | symbol                     | where                                                             | who reaches it                                                                  |
> | -------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------- |
> | `fft` (**the public one**) | `functions/src/matrix-functions/spectral/fft.ts` (mathjs factory) | `import { fft } from '@danielsimonjr/mathts-functions'`                         |
> | `parallelFFT`              | `signal/src/typed/signal-processing/fft.ts`                       | exported as `parallelFFT`; Float64Array in/out; routes to the GPU when opted in |
> | `fft` (**not exported**)   | `signal/src/signal/transforms/fft.ts`                             | internal — backs `conv.ts` only                                                 |
>
> All three now share one core: **`signal/src/signal/transforms/fft-core-f64.ts`**. Optimising the wrong
> one and publishing a claim about it is a mistake that has already been made here — verify with
> `import * as F from '@danielsimonjr/mathts-functions'; F.fft === F.parallelFFT` (it is `false`).
> (The vestigial pre-migration AssemblyScript-source-as-`.ts` under `functions/src/wasm/`
> was deleted 2026-06-27 — the real WASM backend is `assembly/src/`; only the active
> JS dispatch bridges + loader remain in `functions/src/wasm/`.)

`functions/tsconfig.json` now uses `strict:true` (flipped 2026-06-27). The
former ~430 strict violations across the active graph (activated factories +
path-mapped `expression`/`core`) were fixed honestly — the dominant root cause
was typed-function dispatch rejecting concrete-typed impls under
`strictFunctionTypes` (fixed via `MathTSTyped`/`SignatureImpl` using `never[]`
input-position param types). Trust the **export surface in
`functions/src/index.ts` + a green `npm run typecheck`** as the source of truth.

> ⚠️ The `docs/archive/inventory/` reports (dated 2026-04-10) are stale: they predate
> factory activation, evaluator wiring, AND this dormant purge. Do not trust
> their file counts or the active/dormant framing in `02-synced-factories.md`.

---

## Where to find X (navigation hub)

| You want…                                                                                  | Look in                                                                                         |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Statistical kernels, distributions, inference and regression                               | `statistics/src/` and `core/src/special-functions/` via `@danielsimonjr/mathts-core/special`    |
| Vector transforms and fraction parts                                                       | `functions/src/shared/`                                                                         |
| Shared factory loader, matrix algorithms, config view and BigNumber helpers                | `core/src/factory-substrate` via `@danielsimonjr/mathts-core/factory-substrate`                 |
| Numeric types (Complex/Fraction/BigNumber), dispatch bindings, factory                     | `core/src/`                                                                                     |
| Native decimal helpers (`integerSqrt`, BigNumber pow/trig kernels)                         | `core/src/decimal/` via `@danielsimonjr/mathts-core/internal`                                   |
| Typed arithmetic, factory scope and arithmetic promotion                                   | `arithmetic/src/` and `arithmetic/src/arith-factories/` via the package root and `/internal`    |
| Typed trigonometry and leaf factories                                                      | `trigonometry/src/` and `trigonometry/src/trig-factories/` via the package root and `/internal` |
| Matrix factories, solvers, bridge, input checks, sparse products and collection kernels    | `matrix/src/` via `@danielsimonjr/mathts-matrix/internal`                                       |
| Dense/Sparse matrix, JS/WASM/GPU backends, BackendManager, decompositions                  | `matrix/src/`                                                                                   |
| **Shared WebGPU foundation** (GPUContext, BufferPool, ShaderManager, `serializeGpu`, flag) | `gpu/src/` (`@danielsimonjr/mathts-gpu`)                                                        |
| **GPU kernels** (element-wise chain, fused chain+reduce, FFT)                              | `gpu/src/dispatch/`                                                                             |
| Rank-N Tensor (Float64Array)                                                               | `tensor/src/`                                                                                   |
| Autodiff (forward DualTensor, reverse Tape)                                                | `autograd/src/`                                                                                 |
| **Live** math functions (stats, signal, …)                                                 | `functions/src/typed/`, `functions/src/factories/`                                              |
| Computer algebra, symbolic calculus and equation solving                                   | `cas/src/domain/` via [the CAS workspace](cas/README.md)                                        |
| ComputePool / WebWorker ops                                                                | `parallel/src/`                                                                                 |
| Expression parser/compiler/evaluator                                                       | `expression/src/` (wired via `functions/src/factories/evaluate.ts`)                             |
| `.mtsw` notebook runtime (parser, graph, executor)                                         | `workbook/src/`                                                                                 |
| mathjs-compat shim (`create(all)`)                                                         | `compat/src/`                                                                                   |
| AssemblyScript WASM source (the sole WASM backend — functions + matrix)                    | `assembly/src/`                                                                                 |
| Typed dispatch, conversions and vendored typed-function                                    | `typed-function/`                                                                               |
| Thin re-export packages (parser, ast, units, linalg, …)                                    | top-level dirs; they re-export, no impl                                                         |
| Architecture / API / inventory docs                                                        | `docs/Architecture/`, `docs/api/`, `docs/archive/inventory/`                                    |
| Roadmaps, gap analyses, WASM plans                                                         | `docs/roadmap/` (active); dated one-off plans archived in `docs/archive/plans/`                 |
| Standalone tools (dep-graph, benchmarks, mathjs-port)                                      | `tools/`                                                                                        |

Dependency graph and per-package details live in **`CLAUDE.md` → Monorepo
Structure**. Don't duplicate it here — reference it.

> **✅ WASM backend.** AssemblyScript is the **sole WASM backend** for the whole repo
> (binary `mathts-as.wasm`, source `assembly/src/`, SHA-384-verified before instantiation);
> dispatch is **AS→JS**. The legacy native-WASM path and its toolchain have been removed.
>
> - **`matrix`** loads it for consumers through `backendManager.initialize()` (SIMD
>   **matmul** at ≥ 13,824 flops via `backendManager.multiply`, `DenseMatrix.multiply` /
>   `matrix.multiply`, flat `matmul`, matrix `pow`, and `Tensor.matMul`). Public
>   `lu`/`qr`/`cholesky` stay on JS unless a future benchmark wires them.
> - **`functions`** ships the binary and AS bridges (bitwise, elementwise, interpolation,
>   poly incl. fits, signal, sort incl. argsort/rank, special incl. Airy). A test proves each
>   bridge runs its AS export once the module is loaded, but **nothing in the public API
>   loads it**: consumers of `functions` run the JS paths. Only the tests call
>   `wasmLoader.load()`. Wiring that up is an open decision (it changes performance for every
>   consumer, so it needs the measured-tier treatment below).

---

## Acceleration tiers — and how to not lie about them

Four tiers: **JS → parallel (worker pool) → WASM (AssemblyScript) → WebGPU (f32, opt-in)**.
Which one wins is **per-kernel and measured**, never assumed.

**The GPU tier is OFF by default.** `enableGpu()` is the caller's consent to f32 precision; with
the flag off, every path is bit-identical f64. Every GPU dispatch is **never-throw**: it returns
`null` (unavailable / not opted in / below threshold / unsupported op) and the caller falls
through to the exact CPU path.

**Thresholds are per-kernel, not global.** `GPU_MIN_ELEMENTS` (65,536) suits the memory-bound
element-wise chain. The **FFT's threshold is 262,144** — at 65,536 the GPU wins by only 1.17×,
inside the noise and nowhere near enough to trade f64 for f32 (an FFT makes log₂(n) passes, so it
amortises the upload more slowly). A shared threshold is convenient and wrong.

**Things that are deliberately NOT accelerated** — each is a measured loss, not a gap:

- A **standalone GPU reduction** (`ops: []`) — uploads n floats to return one number; 3–9× slower
  than a plain JS sum. Declined on purpose.
- A **single** element-wise op on the GPU — pure transfer tax. Only a _fused chain_ pays.
- The **WASM FFT kernel** — 6× SLOWER than the flat JS core (1039 ms vs 170 ms at n=2²⁰).
  Unreachable from any public export. **Do not wire it up assuming "WASM is faster".**
- Most of **`functions`' WASM bridges, even after `loadWasm()`**. The dispatch policy
  (`functions/src/wasm/policy.ts`) keeps them on JS because the public call measured slower on
  WASM, in two runs of `tools/benchmark/wasm/opt-in.bench.ts`:
  - welch/bartlett PSD 4.0–4.6×
  - resultant, discriminant, Newton/Lagrange divided differences about 4×
  - chirp-Z 3.3×
  - bitwise ops 2.4–3.3×
  - polymul 2.7×
  - goertzel 1.7×
  - the cubic-spline tridiagonal solve and polynomial division about 1.4×
  - Bessel/Airy/elliptic/Carlson up to 1.3×
  - eight element-wise ops up to 1.6×

  The copy in and out costs more than the kernel saves. Only fused chains, the least-squares fits,
  a few element-wise ops in size bands, and `lgamma` from 131,072 elements and sort from 1M run on WASM.

### Benchmarking rules (learned the hard way — the tier order was wrong TWICE)

1. **Measure the path the caller ACTUALLY takes.** Read the dispatch branch. A GPU speedup was
   published against `fftCoreFloat64` while `parallelFFT` was really taking the worker path at
   every size where the GPU engages. Claimed 8.5×; real ~3×.
2. **Measure the symbol a consumer IMPORTS**, not a source file you assume is it. This repo has
   three different `fft`s; the public one was not the one being optimised.
3. **Warm the JIT** (≥5 reps) — a cold baseline inflated a CPU number 3×.
4. **Never `TypedArray.from(typedArray)`** — it is the generic per-element `ToNumber` path,
   ~73× slower than the constructor (433 ms vs 5.9 ms at n=2²⁰). It has corrupted a benchmark,
   a dispatch, and a JS fallback in this repo. Use `new Float32Array(x)`.
5. **A `null` return must FAIL the benchmark**, never be timed as ~0 ms. A dead tier once
   reported as "infinitely fast".
6. **Re-measure ALL tiers in ONE run** before trusting a ranking, and **commit the benchmark** —
   a published table nothing regenerates will rot.
7. **Gate on a reproducible row.** The crossover row is by construction the most marginal and the
   most load-sensitive; assert where the margin is robust and print the rest.
8. **Interleave the tiers and keep a control.** Time the two tiers' reps alternately (ABBA)
   after warming both. A first version of the opt-in bench timed every "off" rep before every
   "on" rep, and JIT warm-up alone then made identical JS paths differ by up to 4.5×. That
   produced fake small-n wins for WASM. Keep a case below every threshold, so both tiers run
   the same code: its ratio is the harness's own bias and must read about 1.00.
9. **A per-op threshold must reach the code that decides.** `ComputePool` methods that
   forwarded to the worker pool without options were governed by the pool's global 50,000, not
   their `thresholdByOp` entry. `sin: 'never'` still went to the workers, and `matmul: 4_096`
   never applied. The bitwise family had the same bug before. Check the call path, not the
   table.
10. **Measure on the engine your users run.** `bun run bench:wasm` runs on Bun, whose engine is
    JavaScriptCore; Node and Chromium run V8, and the winner can flip between them (on 2026-09-25
    `sin`/`cos`/`tan` measured faster in JS on Bun but faster in WASM on V8 at large n). Take
    dispatch decisions from `node tools/benchmark/wasm/run-node.mjs`, which bundles each area with
    esbuild and runs it as its own Node process, and run it twice: a row that flips between runs is
    noise, not a threshold.
11. **Phase 7 speed claims use the A/B harness** (`tools/benchmark/ab/`, scripts `bench:ab:base`
    and `bench:ab`; running `node tools/benchmark/ab/run.mjs` directly is the same). `make-base.mjs`
    builds an isolated base tree under `node_modules/.perf-base` (the default ref is the merge base
    with `origin/main`; a pull request stacked on another branch passes `--ref origin/<base-branch>`),
    and `run.mjs` times it against the current `dist/` on the public symbol, on Node and on Bun
    (`--tsconfig-override=tsconfig.base.json` on Bun), each case in fresh processes. **Never time
    two trees in one process and call the result the gate.** Whichever tree runs second on Node, or
    first on Bun, runs in a different engine state: two identical trees read 0.66 for `prod` on Bun
    and 1.2 for `median` of 100,000 on Node, and the size of that effect changes from process to
    process. The gate therefore uses the single-tree estimate: `R` runs of two processes per side,
    each process timing one tree alone, alternating base, head, head, base; the ratio is the median
    head time over the median base time. Two-tree processes (one per import order, with the call
    order following the import order) still run, for the bit-identical check (`same.mjs` tells `-0`,
    `0` and `NaN` apart and fails a `null` result), the A/A twin, and a "Two-tree" cross-check
    column. Gate on at least five runs: a `gain` case at 0.95 or lower on both engines, every case
    at 1.02 or lower (a case above that is rerun with nine runs), and in a `--control` session every
    A/A' ratio inside ±2%. A process sits ±3-5% from the next on the same code, so one run has a
    noise floor of about ±5%: never read a single-run 1.03 on code the change does not touch. Time
    the engines with a real Node: under `bun run`, the bunfig makes `node` Bun, and the runner looks
    for another `node` on PATH (`PERF_NODE` overrides it).

---

## Browser / WebGPU testing

- `npm run test:browser` → `vitest.config.browser.ts` (Playwright). Local uses **system Chrome,
  headed** — Playwright's bundled `chrome-headless-shell` has **no GPU adapter**, which once made
  the whole suite a silent no-op. CI uses full Chromium in new-headless mode; the config is
  keyed off `process.env.CI`.
- **CI has a WebGPU adapter, and it is SOFTWARE (SwiftShader).** So `skipIf(!adapter)` does **not**
  skip there. Two consequences:
  - **Perf assertions must gate on `REAL_GPU`** (`functions/tests/helpers/gpu-hardware.ts`).
  - **f32 tolerances must come from the WGSL spec, not from your card.** WGSL only promises
    `sin`/`cos` to 2⁻¹¹ (~4.9e-4) _absolute_; SwiftShader spends that allowance where NVIDIA does
    not. Use `F32_REL_TOL` / `PEAK_REL_TOL`, which are adapter-gated.
- Wall-clock CPU benchmarks live in `tests/performance/` and run **isolated** via
  `npm run test:bench` (`vitest.config.bench.ts`, single-threaded). In the aggregate they measure
  machine contention, not code.

### WGSL gotchas (all cost real time)

- `shared` is a **reserved word**.
- WGSL **const-folds** `bitcast<f32>(0x7fc00000u)` even inside a function body and then rejects
  NaN/±Inf. Pass IEEE bit patterns in via a **uniform**.
- WGSL leaves `log(x<=0)`, `atanh(|x|>=1)`, and division by zero **indeterminate** — guard them or
  the GPU disagrees with JS.
- **A validation error does NOT throw.** It invalidates the command buffer, `submit()` does
  nothing, and the zero-initialised staging buffer reads back as **zeros** — a silently wrong
  answer. Check device limits _and_ use `pushErrorScope('validation')`.
- The error scope is a **per-device LIFO stack**, so concurrent dispatches pop each other's scope.
  Every GPU entry point must funnel through the shared `serializeGpu` (in `gpu/src/`).
- `BufferPool` rounds sizes **up** — bounds-check against an `n` uniform, never `arrayLength()`.

---

## File boundaries & conventions

- **Import extensions:** use `.js` (ESM resolution). Exception: `tensor/src/`
  uses bare relative imports (tsdown bundles it). Match the existing style per
  package — check a sibling file before adding imports.
- **Naming:** files `kebab-case.ts`, classes `PascalCase`, functions/vars
  `camelCase`, constants `UPPER_SNAKE_CASE`.
- **Commits:** Conventional Commits (`feat(matrix):`, `fix(workbook):`). Atomic.
- **Re-export packages** (`parser/`, `ast/`, `evaluator/`, `units/`, `numbers/`,
  `linalg/`) contain
  **no implementation** — edit the source package they re-export, not these.
- **Finite complexes, homology and persistence** live in `topology/src/`.
- **Root systems and exact Lie characters** live in `lie/src/`.
- **Oriented diagrams and link polynomials** live in `knots/src/`.
- **Fusion rings, modular data and invariants** live in `fusion/src/`.
- **Laurent and quantum arithmetic** lives in `algebra/src/`. Keep the existing functions algebra factories in place.
- **Lean integration** lives in `lean/`. Keep processes behind `./node` and run
  `bun run lean:build` only with the pinned toolchain installed.
- **Image processing** lives in `image/src/`. Add new operators to `image/src/index.ts` and
  their tests to `image/tests/`. The functions package re-exports the image entry.
- **Signal processing** lives in `signal/src/signal/`. The functions package re-exports the domain
  and installs acceleration hooks in `functions/src/typed/signal.ts`.
- **Conflict-resistant shared files.** `compat/src/index.ts` is wiring only: the
  function re-export list lives in `compat/src/factories/function-reexports.ts` (one name
  per line, sorted) and the wrappers in `compat/src/factories/named-instance-exports.ts`;
  parity gap labels go into the per-issue JSON files under
  `compat/tests/parity/known-gaps/`, and changelog entries go into
  `changelog-fragments/`. Do not reintroduce hand-edited shared-list files —
  parallel PRs conflict on them (see `CLAUDE.md` → compat and Versioning).
- **Carry work to RELEASED.** Versioning is via Changesets. Tagging, GitHub Releases, and npm
  publish run only when the repository variable `RELEASES_ENABLED` is exactly `true` (unset is
  off). The version PR still opens on each push; leave it unmerged; do not set
  `RELEASES_ENABLED` as part of this work; do not tag or publish by hand. Set
  `RELEASES_ENABLED=true` to re-enable;
  do not delete the workflows. `publish.yml` gates the same variable on all three triggers.
  The flow when releases are on: changeset → commit → push → the Release workflow opens a
  "chore: release packages" PR → merge it. That merge bumps versions. The same workflow then
  tags each bumped package (`name@version`), opens a GitHub Release, and calls the Publish
  workflow in that run. Publish
  (`.github/workflows/publish.yml`) builds and packs with `changeset pack`, then a second
  job publishes those tarballs with `npm publish`. Versions already on npm are skipped, and
  each publish uses the access from the plan (`public`). Auth is
  the repository secret `NPM` (`NODE_AUTH_TOKEN`) — no `id-token: write`, and no provenance,
  because provenance needs that OIDC token. The secret is not named `NPM_TOKEN`. Releases
  created with `GITHUB_TOKEN` do not fire `release` for other workflows, which is why Publish
  is called in-process rather than waiting on the event. A release a person creates does
  trigger Publish, and so does **workflow_dispatch** on Publish. Versions already on `main`
  (the push did not change a `version` field — the packages bumped by #334) are published
  that way. Do not `npm publish` from a workstation.
  **Then verify against the registry, not the publish log** — `npm pack` the published tarball
  into a clean dir _outside_ `~` and typecheck a real consumer against it with
  `skipLibCheck: false`. A green repo gate is not a working package.
- **Record the changelog entry as a fragment, not a `CHANGELOG.md` edit.** Every PR that
  changes release-relevant code adds one `changelog-fragments/YYYY-MM-DD-<slug>.md` file (one
  `### Added|Changed|Fixed|…` heading plus its bullets; format in
  `changelog-fragments/README.md`). Do not hand-edit `CHANGELOG.md`: the top of
  `[Unreleased]` is one line, so parallel PRs that insert bullets there conflict and force
  re-merges and full CI reruns. The release version PR assembles the pending fragments into
  `CHANGELOG.md` newest first (`bun run version-packages` runs
  `tools/release/assemble-changelog.mjs`) and deletes them. The CI gate
  (`tools/test/check-changelog-fragment.mjs`) requires a fragment for non-docs PRs; docs-only
  changes (markdown, `docs/`, `.github/`, `.changeset/`, this directory) are exempt, and a
  direct `CHANGELOG.md` edit is still accepted while in-flight PRs transition.

---

## Security invariants — DO NOT REGRESS

From the 2026-05-01 security release. Any change touching these must preserve them
(regression tests guard each):

1. **WASM SHA-384 verification.** Canonical logic is `core/src/platform/wasm-loader.ts`
   (`sha384OfBuffer` / `verifyWasmIntegrity`). `WasmModuleLoader` in the same
   module runs the compare in `precompile`, `loadNodeWasm`, and `loadBrowserWasm`
   before compilation for the functions loader. Matrix uses the same verifier
   in `WASMBackend.loadAsModule`. Never skip verification on streaming paths. Tests:
   `functions/tests/security/wasm-integrity.test.ts`,
   `matrix/tests/security/wasm-integrity.test.ts`.
2. **Expression sandbox.** All property/method access in `expression/src/` must
   go through `getSafeProperty`/`setSafeProperty`/`getSafeMethod`
   (`expression/src/sandbox/customs.ts`). No direct `obj[name]`. Test:
   `expression/tests/sandbox/sandbox.test.ts`.
3. **WorkerPool timeout.** `parallel/src/WorkerPool.ts#execute()` `timeoutMs` +
   hung-worker replacement plumbing must stay.

---

## Testing protocol

- Always `import { describe, it, expect } from 'vitest'` explicitly (the
  `globals` setting is inconsistent across package configs).
- Test files: `*.test.ts` colocated in each package's `tests/`.
  Cross-package: `tests/integration/`, `tests/wasm/`.
- `assembly/tests/run.js` is a node runner (not vitest), needs
  `--experimental-wasm-simd`.
- **Stale-`dist` gotcha:** a package's tests import the _built_ `dist/` of its
  dependencies (workspace resolution), **not** their `src/`. So after editing a
  dependency (e.g. `core`), a direct `npx vitest run` in a downstream package
  (e.g. `autograd`, `functions`) runs against a **stale `dist`** and can report
  false failures — e.g. a new `core` export shows as `undefined`. Fix: rebuild the
  changed dependency first (`npx turbo build --filter=<pkg>` or its `tsdown` build),
  or run the suite via `npm run test` (turbo `test` depends on `["^build","build"]`,
  so `dist/` is fresh). Don't chase a downstream test failure until the deps are built.
- **Partial-`tsdown` gotcha:** running `tsdown src/index.ts` by hand for a quick
  rebuild wipes `dist/` (tsdown cleans by default) but skips a package's _other_ build steps (e.g. copying
  `mathts-as.wasm` into `functions/dist/wasm/`), leaving an incomplete `dist`. Use the
  package's full `build` script (via turbo) when the wasm binary or `.d.ts` tree matters.

---

## Context File Suite

This project uses the Agentic Context File Suite (ACFS):

- `README.md` — Project identity (human-facing)
- `AGENTS.md` — This file. Cross-agent behavior rules.
- `CLAUDE.md` — Claude-specific invariants + full monorepo reference. Complements
  this file (auto-loaded by Claude Code).
- `CHANGELOG.md` — Project history. Consult before breaking changes.
- `docs/` — Architecture, API, inventory, roadmaps, plans.

There is no project-scoped `memory/` or `wiki/` yet (Standard/Full tiers).
Add them via the `documentation` skill if multi-session memory becomes useful.

### Context File Maintenance

| File                      | Update trigger                                         | Who           |
| ------------------------- | ------------------------------------------------------ | ------------- |
| `README.md`               | Major project changes                                  | Human         |
| `AGENTS.md`               | New conventions/tools/agent feedback                   | Human + agent |
| `CLAUDE.md`               | Claude-specific invariants, structure changes          | Human + agent |
| `CHANGELOG.md`            | Every release                                          | Human + agent |
| `docs/archive/inventory/` | After large feature/activation waves (currently stale) | Agent         |
