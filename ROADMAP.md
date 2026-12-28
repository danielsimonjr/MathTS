# MathTS Roadmap

MathTS is a TypeScript rewrite of [mathjs](https://mathjs.org) with WASM / WebGPU /
WebWorker acceleration, plus a reactive YAML-based **Scientific Workbook** (`.mtsw`)
system. This document is **forward-looking**: what's planned and why. Shipped history
lives in per-package `CHANGELOG.md` files and in `TODO.md` (the working tracker).

_Last updated: 2026-12-09._

> **Process:** features follow the lifecycle in [`docs/FEATURE_WORKFLOW.md`](docs/FEATURE_WORKFLOW.md)
> — idea → (lightweight brainstorm + CDG placement probe) → ROADMAP entry →
> (Definition of Ready) → SPEC → PLAN → `TODO.md` → dev-workflow. Run
> `bun run docs:roadmap-check` when reconciling this file.

## Lean integration (#3024)

The [Lean plan](docs/roadmap/LEAN_INTEGRATION_PLAN.md) starts with an optional
private workspace, pinned core toolchain and independent proof checks (#3026,
#3027). Arithmetic terms (#3028) precede certificates (#3029).

## Guiding principles

- **Everything builds on `mathts-core`** — shared types, typed-function dispatch, and the
  factory pattern; packages don't reinvent primitives.
- **Zero-dependency where it counts** — the plot core is pure-string SVG/TikZ; heavy or
  native work (rasterization, LaTeX compile, WASM) is opt-in behind subpaths or external
  tools, never bundled into the browser-facing surface.
- **Oracle-pinned correctness** — tests pin to implementation-independent references
  (closed forms, tables, scipy/mpmath), never round-trips against the implementation itself.
- **Repo invariants** — strict TypeScript, `oxlint --deny-warnings`, and **0 dependency-graph cycles**
  (enforced by `bun run docs:deps`) on every change.

## Near-term (active)

### Post-compat-release parity roadmap

The mathjs 15.3.0 compat full-suite is the prerequisite milestone
([`docs/archive/plans/2026-11-26-mathjs-full-suite-plan.md`](docs/archive/plans/2026-11-26-mathjs-full-suite-plan.md),
`@danielsimonjr/mathts-compat`). Everything else that was open on 2026-11-26
is sequenced in
[`docs/archive/plans/2026-11-26-future-features-parity-roadmap-plan.md`](docs/archive/plans/2026-11-26-future-features-parity-roadmap-plan.md).

That plan accounts for all **145** open issues at snapshot time:

| Phase        | What                                                                                                                                                                                              | Issues                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Prerequisite | mathjs 15.3.0 compat full-suite (other plan) — **✅ complete** (#1773, #1776–#1794 closed; plan `2026-11-26-mathjs-full-suite-plan.md`)                                                           | #1773, #1776–#1794 (20)                                                 |
| Phase 0      | Post-compat filename sweep + unified `core/src/error/` — **✅ complete** (#1799, #1800 closed; PR #1841–#1842; `core/src/error/messages.ts`, `core/tests/error/error-framework.test.ts`)          | #1800, #1799                                                            |
| Phase 1      | Foundations: numbers, arithmetic, trigonometry, unit registry, sparse matrix, tensor, array language                                                                                              | #1602, #1604–#1613, #1706–#1710                                         |
| Phase 2      | Numerical correctness and breadth: statistics, signal, specials, polynomials, quadrature, ODE, optimization, interpolation, linalg, geometry, graphs, discrete math, control, PDE, finance, image | #1592–#1596, #1599, #1601, #1603, #1614–#1617, #1627–#1643, #1655–#1705 |
| Phase 3      | Symbolic: CAS bugs and breadth, expression language, symbolic regression (except throughput)                                                                                                      | #1597, #1598, #1600, #1618–#1626, #1644–#1648, #1650–#1654, #1711       |
| Phase 4      | Throughput, compat convention flags, plot helpers, close the six-system tracker                                                                                                                   | #1649, #1712, #1713, #1714                                              |

Native packages (`core`, `typed-function`, `matrix`, `functions`, `workerpool`, `gpu`, `parallel`) stay MathTS-native. Reference-system quirks that disagree with NumPy/SciPy stay in `compat/`.

### WASM, workpool, and WebGPU optimization

Acceleration work is sequenced separately from the parity issues, from the same
inventory the code was checked against
(`docs/superpowers/optimization/inventory.json`, README in that directory):

[`docs/archive/plans/2026-11-26-wasm-workpool-webgpu-optimization-plan.md`](docs/archive/plans/2026-11-26-wasm-workpool-webgpu-optimization-plan.md).

Wave 0 would wire the public dense product and flat `matmul` through the thresholds
already measured in code (WASM GEMM at 13_824 flops, pool matmul at 7_077_888
multiply-adds). **As of 2026-12-09, Wave 0 is not shipped:** `matrix/src/types/dense/arithmetic.ts`
still calls `gemmF64`, and `arithmetic/src/arith-dispatch/arithmetic.ts` `matmul` stays on
`matmulSequential`. Later waves add import-free AssemblyScript only for ranked
kernels, pool fan-out only where copy cost is paid back, and WebGPU only where
`enableGpu()` and the per-kernel size cut amortize the transfer. It sits beside
the compat full-suite plan and the future-features parity plan above; it does
not reorder those issues.

### Scientific Workbook capabilities

The `.mtsw` runtime is headless (CLI + JSON-RPC serve); the GUI will sit on top of it.
Remaining deferred capabilities, most-actionable first:

- **Interactive (JS) charts** — client-side interactive chart cells alongside the static
  SVG/TikZ output.
- **Multi-doc serve** — today `mtsw serve [<file>]` serves one workbook; serving several
  documents from one process is still open. (Mid-run event streaming and `--expect-hash`
  optimistic-lock writes shipped in the workbook CLI.)

### Package hardening (audit follow-ups)

Open subset of `BUG_AUDIT_2026-05-25.md`:

- **B-5** — mathjs upstream drift tracking (the `.ts→.ts` sync model is dead; new upstream
  work needs manual JS→TS porting via `tools/mathjs-port/`).

_(B-3 cross-package WASM dist-hop — resolved: `defaultWasmLocation()` in
`functions/src/wasm/resolve.ts` and `matrix/src/backends/wasm/resolve.ts`.)_

_(B-4 SVD skips, B-8 AssignmentNode FIXME, B-9 `@ts-nocheck` were verified resolved 2026-07-09. B-7, the dev-only `esbuild`/`tsup` advisory, closed when the build moved to `tsdown`: `tsup` and its nested `esbuild` copy left the install tree. `esbuild` is back only as a root dev dependency at `^0.28.1`, for the benchmark runner.)_

## Medium-term

### Electron GUI

[MathTS Workbench](workbench/README.md) is a desktop application workspace package for
local `.mtsw` and `.mdz` files ([#3172](https://github.com/danielsimonjr/MathTS/issues/3172)).
It uses FourJS controls and on-demand SciEngJS equation previews. A sandboxed window
calls the workbook library through a small host bridge and exports via the CLI.
The runtime stays independently testable. Signed installers and automatic updates remain future work.

### Workbook release-readiness

[The workbook runtime](workbook/README.md#native-mdz-preview) supports an opt-in MDZ
preview across the CLI, Node library, sessions and desktop app. New workbooks default
to YAML while [#3168](https://github.com/danielsimonjr/MathTS/issues/3168) tracks
installed-package testing, platform and accessibility checks, and user feedback on
editing, sharing and recovery. Review that evidence before any default change.

## Explicitly out of scope (documented non-decisions)

These are **not** backlog; each has a written rationale and was deliberately not pursued:

- **`eigs` / SVD acceleration** — the correct path is the factory implementation; the
  fast symmetric path was **removed** after it was found to return wrong eigenvalues.
  There is no correct sync speedup left to capture.
- **General `polyFit` / `leastSquares` API** — broader least-squares surface beyond the
  measured WASM `poly_fit_f64` / `cheb_fit_f64` / `legendre_fit_f64` dispatch (see
  `functions/src/wasm/policy.ts`) remains a product decision, not a missing kernel.
- **Unified f32 WebGPU path** — design spec written; not pursued as a standalone
  effort. Superseded by the phased WebGPU acceleration design
  (`docs/superpowers/specs/2026-07-10-webgpu-acceleration-design.md`); its first
  slice, Spec 1a (shared GPU foundation extraction), has now landed — see
  Candidates/Icebox below.

## Candidates / Icebox

Raw ideas not yet promoted to Near-term — one line each, no spec until they pass
the Definition of Ready (see the process doc). Add here so ideas aren't lost.

- **WebGPU acceleration tier (browser flag-gated)** — add WebGPU as a THIRD acceleration
  backend behind the existing WASM/parallel dispatch, selected by size **and** an in-browser
  WebGPU-enabled flag (mirroring how the WASM/parallel tiers are chosen today). `matrix`'s
  `GPUBackend.matmul` is the experimental starting point — currently NOT routed by
  `BackendManager` (very high gpu threshold) and not validated. Harness ready:
  `tools/benchmark/gpu/bench-3way.*` (browser via the `claude-in-chrome` plugin). See
  [`project-webgpu-experimental-wasm-real`] memory.
  - **Spec 1a — shared GPU foundation extraction: LANDED (2026-07-10).** `GPUContext`,
    `BufferPool`, `detect`, and a generic `ShaderManager` moved into a new leaf package
    `@danielsimonjr/mathts-gpu`; `matrix`'s `GPUBackend` registers its own
    matmul/transpose/reduce WGSL onto the shared `ShaderManager` at init, and re-exports
    the whole foundation for back-compat. Pure refactor, no routing/behavior change.
  - **Spec 1b — partial.** `enableGpu()` and `GPU_MIN_ELEMENTS` (65,536) ship in
    `@danielsimonjr/mathts-gpu` and are re-exported from `functions`; fused GPU chains and
    FFT dispatch exist behind the flag. Routing through `BackendManager` remains dormant
    (no `'gpu'` backend registered there).
  - **Spec 2+** — `functions` package `*GpuDispatch` bridges for the data-parallel ops
    below, mirroring the existing `*Dispatch` WASM-bridge pattern.
  - **Baseline coverage** (CDG `wasm-pairing`/`parallel-pairing`, 218 functions): **39 WASM ·
    52 parallel-only · 127 none**.
  - **WebGPU targets = data-parallel ops**: elementwise arithmetic/transcendental/special
    functions, reductions (`sum/mean/std/min/max/norm/dot`), `matmul`, FFT — where GPU wins
    at scale. Plus the ~28 GPU-friendly JS-only elementwise (`besselI/K`, distributions
    `*PDF/*CDF/*PMF`, `digamma`, `erfi`, `hermiteH/laguerreL/legendreP`, …).
  - **NOT WebGPU targets** (~39): scalar/structural — relational (`compare/equal/…`),
    number-theory (`gcd/divisors/eulerPhi/…`), combinatorics, complex-scalar (`arg/conj`),
    formatting. Branch-heavy + small; no GPU benefit.

## Recently shipped

> Short rolling window (most recent first). Full history lives in per-package
> `CHANGELOG.md`; prune this list periodically so ROADMAP stays forward-looking.

- **2026-11-29 — Core error framework + native naming cleanup (#1799, #1800).**
  Unified hierarchy under `core/src/error/` (`MathError`, `messages.ts` catalog);
  `MathjsError.ts` removed. Native packages shed `mathjs` filenames and export
  names; JSON tag defaults to `mathts` (`core/src/types/json-tag.ts`). Evidence: PR
  #1841–#1842, `compat/tests/error-mapping-1799.test.ts`,
  `changelog-fragments/2026-11-29-core-error-framework.md`.

- **2026-11-26 — mathjs 15.3.0 compat full-suite prerequisite closed.**
  Issues #1773 and #1776–#1794 are closed on GitHub; execution plan
  `docs/archive/plans/2026-11-26-mathjs-full-suite-plan.md`. Release
  checklist #1806 remains open.

- **2026-11-04 — Gap analysis closure (32 items, 5 batches).** A verified
  SciPy/NumPy/SymPy/mathjs/MATLAB diff (`docs/roadmap/GAP_ANALYSIS_2026-11-04.md`,
  579 candidate names grep-verified against every package's `src/`) and its full
  work list, all pure-TS in `functions`: weighted/robust statistics, effect sizes,
  nine extra distributions, sign/runs/Mood/G tests, Wasserstein/energy/MI distances;
  `erfinv`/`erfcx`/`dawson`, E1/Eₙ/Shi/Chi, spherical Bessel + Hankel + zeros,
  Wigner 3j/6j/Clebsch–Gordan/spherical harmonics, Hurwitz ζ/Dirichlet η; differential
  evolution, simulated annealing, constrained minimization, Gauss–Hermite/Laguerre/
  Jacobi/Chebyshev rules, tanh-sinh, Clenshaw–Curtis, `dblquad`/`tplquad`, Fornberg
  coefficients; modular arithmetic, arithmetic functions, integer sequences,
  Diophantine/Pell/Frobenius/Zeckendorf, HNF/SNF/LLL, Sturm real roots; ten windows,
  waveforms, Lomb–Scargle, `tf2ss`/`ss2tf`/`cont2discrete`/`tf2zpk`, DTW, special
  matrices, subspace angles/`signm`/`cholupdate`, geometry predicates, polygon ops,
  curve utilities. Also surfaced `conv2`, `sinc`, `qrPivoted`, `lq`/`rq`/`ql`,
  `condest`, `eigvals`, `powerIteration`, `matrixPinv` on the `functions` barrel.
  Real-order `besselJ`/`besselY` (previously rounded ν to an integer) fixed at root.

- **2026-07-10 — WebGPU foundation extraction (Spec 1a).** New leaf package
  `@danielsimonjr/mathts-gpu` (`GPUContext`, `BufferPool`, `detect`, generic
  `ShaderManager`); `matrix`'s `GPUBackend` rewired onto it, full back-compat
  re-export, no behavior change. Design:
  `docs/superpowers/specs/2026-07-10-webgpu-acceleration-design.md`.
- **2026-07-09 — Export-formats expansion.** `plot@0.3.0` Node-only `./render` bridge
  (`renderToFile` SVG→PNG/PDF, `latexToPdf` LaTeX→PDF; external-tool, zero bundled deps,
  shell-escape off by default); `expression@0.6.0` `Node.toMarkdown()` / `Node.toDOT()`;
  workbook `toDOT(graph)` + `graph -f dot` + `export --format json` / `--format pdf`.
- **2026-07-08/09 — LaTeX output.** `plot@0.2.0` `toTikZ()` (scene + pluggable backend);
  workbook `export --format tex`.
- **2026-07 — Plot package** (2D/3D headless SVG), **Unit merge** (one `Unit` in core),
  **stats/prob → matrix parity**, **matrix acceleration** (SIMD matmul, native LU det/inv).

## Output/serialization surface (current)

A quick map of what MathTS can emit today:

| Layer             | Formats                                                                                                     |
| ----------------- | ----------------------------------------------------------------------------------------------------------- |
| expression `Node` | `.toString` · `.toTex` · `.toHTML` · `.toMathML` · `.toMarkdown` · `.toDOT`                                 |
| plot charts       | SVG · TikZ · (via `./render`) PNG · PDF                                                                     |
| workbook document | HTML/CSS · LaTeX (`toTeX`/`toPDF`) · JSON · `.mtsw` round-trip · Graphviz (`toDOT`) · Mermaid (`toMermaid`) |
| workbook CLI      | `mtsw export --format html \| tex \| json \| pdf` · `mtsw graph -f mermaid \| dot`                          |
