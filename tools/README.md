# tools/

Agent-facing utilities for **understanding and maintaining** the MathTS codebase. These
are NOT part of the shipped library — none is a workspace member, none is built into a
package, and **package `src/` and test files must never import or use them** (provenance
comments citing a benchmark are fine; usage is not). Run them at the repo level.

## CI for documentation and tools

For pull requests limited to documentation, tools and repository metadata,
CI checks formatting on changed files and runs the affected documentation and
tool tests on Node 22. A prose edit can skip the workspace build. JavaScript
and TypeScript samples keep their checks against built packages. Reference
pages keep the generator checks, including the dependency graph.

To reproduce the checks from the repository root after a frozen install,
set `BASE_SHA` and `HEAD_SHA` to the two commits or set `CHANGED_FILES` to
newline-separated repository paths. Run these commands with Node 22.

```sh
node tools/ci/run-docs-only-tests.mjs --format
node tools/ci/run-docs-only-tests.mjs --build-required
# Run bun run build here if the previous command prints build_required=true.
node tools/ci/run-docs-only-tests.mjs
```

The selector in `tools/ci/select-docs-gates.mjs` keeps the full documentation
manifest for unknown inputs and mixed scopes. Missing change lists also
select every `tools/test/*.test.mjs` file. Changes to `tools/ci/`, workflows
and release pull requests run the full CI suite.

## Dependency graph

| Tool                                 | What                                                                                                                                                                                        | Run                                                                                                                                              |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `create-dependency-graph/` (**CDG**) | Generator: heavy TS parse → the `docs/Architecture/*` artifacts (graph, cycles, reachable/dormant, API, wasm/parallel pairing, coverage; generated, not committed). _Legacy nickname: DGT._ | `bun run docs:deps`                                                                                                                              |
| `query-dependency-graph/` (**QDG**)  | Consumer: reads CDG's `dependency-graph.json` (no re-parse) → queries + emits `dependency-reverse.json` / `node-safety.json`.                                                               | `bun run docs:graph -- <dependents\|symbol-users\|is-public\|node-safety\|cycles>` · `bun run check:browser-safety` · `bun run docs:deps:derive` |

CDG generates; QDG queries. Deliberately kept separate (heavy parse vs instant read). See
[`docs/FEATURE_WORKFLOW.md`](../docs/FEATURE_WORKFLOW.md).

## Doc / manifest generators

| Tool                               | What                                                                                                                                                                                                       | Run                                                                                                         |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `generate-functions-reference.mjs` | Regenerate the "Complete export index" blocks so API docs can't drift from export surfaces. Exits 1 instead of writing when a target dist is missing, older than `src/`, or missing a barrel value export. | `bun run docs:functions` · `bun run docs:functions:check`                                                   |
| `generate-wasm-manifest.mjs`       | SHA-384-hash every `.wasm` → `wasm-manifest.json` (feeds the WASM integrity invariant).                                                                                                                    | `node tools/generate-wasm-manifest.mjs <dir>` (no `--check`; CI hashes via consumer-typecheck / wasm tests) |
| `roadmap-check/`                   | ROADMAP/TODO consistency (npm-version claims + stale-TODO).                                                                                                                                                | `bun run docs:roadmap-check`                                                                                |

## Benchmarks

| Dir               | Style                              | What                                                                                                                                 | Run                                                                        |
| ----------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| `benchmark/`      | TypeScript via `bun`, npm-scripted | Maintained suite: `parallel/` (worker break-even), `tensor/`, `wasm/` (JS-vs-AS), `gpu/`.                                            | `bun run bench:parallel\|tensor\|wasm\|elementwise\|special\|sort\|matrix` |
| `benchmark/*.mjs` | MJS, ad-hoc                        | One-off micro-benches: `backend-audit`, `decomp-audit`, `matmul-*`, `elementwise-wasm-*`, `ws2-*`. Needs `npm run build:wasm` first. | `node tools/benchmark/<file>.mjs`                                          |

**3-way backend bench (JS/TS vs WASM vs WebGPU)** — `benchmark/gpu/bench-3way.{entry.ts,html}`.
Drives the REAL matrix backends (`jsBackend.multiply`, `WASMBackend.multiply` AS-SIMD,
`GPUBackend.matmul` WebGPU). WebGPU only runs in a browser, so it's esbuild-bundled and
opened as a page: `npm run bench:backends:serve` (builds + serves on :8099 + opens the
page), then click **Run**. `bench:backends:build` just produces the bundle (gitignored
artifact). JS-vs-WASM validated headless (~11× at n=256, f64-exact).

> **WebGPU is opt-in** (`enableGpu()` in `@danielsimonjr/mathts-gpu`) and trades f64 for f32.
> CI runs a browser smoke suite with a software adapter; perf claims must gate on real hardware.
> Matrix `GPUBackend` and `functions` fused GPU paths are measured per kernel — see `AGENTS.md`.

## LLM-context helpers

| Tool                    | What                                                               | Run                                                                         |
| ----------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| `compress-for-context/` | CTON compressor — format-specific compression for context windows. | `bun tools/compress-for-context/compress-for-context.ts <input>`            |
| `chunking-for-files/`   | Split large files into editable chunks + merge back.               | `bun tools/chunking-for-files/chunking-for-files.ts split\|merge\|status …` |

Both round-trip. `compress-for-context -d` restores the input byte for byte at `light` and
`medium` (the default) for every format. At `aggressive` it restores the input after the
documented lossy steps (comment and whitespace removal for markdown, text/log, code, xml/html;
`--help` lists them); JSON, YAML, CSV and TSV stay lossless at every level. Files of the earlier,
unversioned compressed format are still read. `chunking-for-files` writes each chunk as a verbatim
slice of the source, so `merge` of unedited chunks restores the file byte for byte, line endings
and final newline included. `node --test tools/test/compress-for-context.test.mjs
tools/test/chunking-for-files.test.mjs` pins both (CI: "Context tool round-trip tests").

## Standalone executables (`build:exe`)

`create-dependency-graph/`, `compress-for-context/` and `chunking-for-files/` are standalone
npm projects (own `package.json` and `package-lock.json`). Each can also be built into a
single executable with [`@yao-pkg/pkg`](https://github.com/yao-pkg/pkg):

```bash
cd tools/<tool>
npm ci
npm run build:ts          # type-check only (tsc, noEmit)
npm run build:bundle      # esbuild: <tool>.ts -> dist/<tool>.cjs (one CommonJS file, dependencies inlined)
npm run build:exe         # bundle + pkg: dist/<tool>.exe (node22-win-x64)
npm run build:exe:linux   # bundle + pkg: dist/<tool> (node22-linux-x64)
npm run build             # build:ts + build:exe
```

`dist/` is git-ignored, so the bundle and the executables are never committed. pkg downloads
its Node base binary on the first build of a target (cached in `~/.pkg-cache`). The tools
still run from source with `bun` as shown above; the executables are for machines without it.

## Correctness & porting

| Tool                      | What                                                                                                                                            |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `math-correctness-audit/` | External-oracle differential test (`eval.mjs` calls built `functions`/`matrix` dist → `outputs.json`; a separate mpmath/scipy oracle compares). |
| `mathjs-port/`            | Manual JS→TS porting workspace (`port_*.py`, `audit_*.py`, `drafts/`) — now the `.ts→.ts` sync is dead.                                         |

## Codebase inventory (Python)

| Tool                                                   | Status                                                                                 |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `build-mathts-inventory.py` · `inventory.py <section>` | Structured inventory → `codebase-inventory.json`.                                      |
| `find-removal-candidates.py`                           | Finds removable non-code files (Dropbox conflicts, sourcemaps).                        |
| `scan-inventory.py`                                    | **Pre-monorepo** — scans the vestigial root `src/`; use CDG/QDG for current structure. |
| `scan_missing.py`                                      | **DEPRECATED** — the `.ts→.ts` mathjs sync is dead (mathjs removed its `.ts` files).   |
