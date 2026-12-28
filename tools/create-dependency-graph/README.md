# create-dependency-graph (CDG)

The MathTS dependency-graph **generator** — a heavy TypeScript parse (run via `bun`) that
scans the whole codebase and emits the `docs/Architecture/*` documentation. Its read-only
consumer counterpart is `tools/query-dependency-graph` (QDG), which reads the JSON this
tool produces without re-parsing.

> **CDG** is the current nickname; the legacy nickname **DGT** refers to this same tool.

## create-dependency-graph.ts

Scans the codebase and generates comprehensive dependency documentation.

**Usage:**

```bash
# Run via npm script (recommended)
bun run docs:deps

# Or run the entry directly
bun tools/create-dependency-graph/create-dependency-graph.ts --root=.

# Or build a standalone executable (from tools/create-dependency-graph, after `npm ci`)
npm run build:exe         # dist/create-dependency-graph.exe (node22-win-x64)
npm run build:exe:linux   # dist/create-dependency-graph (node22-linux-x64)
dist/create-dependency-graph --root=<repo root>
```

`build:exe` first bundles the source and `yaml` into `dist/create-dependency-graph.cjs`
with esbuild (`npm run build:bundle`), then packs that file with pkg; see
[`tools/README.md`](../README.md#standalone-executables-buildexe).

**Output:** (the repository does not commit these files; `.gitignore` names each of them.
`docs:deps` needs `functions/dist/wasm/mathts-as.wasm`, so run `bun run build` first:
`bun run build:wasm` alone is not enough)

- `docs/Architecture/DEPENDENCY_GRAPH.md` - Markdown documentation
- `docs/Architecture/dependency-graph.json` - JSON data structure
- `docs/Architecture/unused-analysis.md` - unused exports **and dormant files**: source
  files reachable from no entry/build root, split into _orphaned_ (reachable from nothing
  — delete/wire candidates) and _test-only_ (imported by a test, ships nothing); `.d.ts`
  ambient declarations excluded
- `docs/Architecture/wasm-pairing.md` / `wasm-pairing.json` - WASM accelerator ↔
  function pairing: which public `mathTyped` functions route to a WASM bridge
  (`*Dispatch`) vs run pure-JS (generated only when `functions/src/typed/` is in scope)
- `docs/Architecture/parallel-pairing.md` / `parallel-pairing.json` - worker-pool
  (parallel) ↔ function pairing: which public `mathTyped` functions dispatch to
  `computePool` (named op or generic kernel) and whether that op's threshold is
  active or `'never'` (wired but always inline JS). Thresholds are parsed from
  `parallel/src/ComputePool.ts` (`DEFAULT_THRESHOLD_BY_OP` + `thresholdElements`);
  generated only when `functions/src/typed/` is in scope
- `docs/Architecture/webgpu-pairing.md` / `webgpu-pairing.json` - the GPU analog of
  wasm-pairing. Reports GPU routing in **two buckets**, because the GPU pays off in a
  different shape than WASM does:
  - **`standaloneAccelerated`** — plain exported functions that route to WebGPU
    (`fuseUnaryChainAsync`, `elementwiseChainGpuDispatch`, `gpuMatmul`/`gpuAdd`/
    `gpuTranspose`/`gpuScale`). **This is where the GPU acceleration actually lives.**
  - **`gpuAccelerated`** — public `mathTyped` typed-dispatch functions that route to
    WebGPU. **A count of 0 here is EXPECTED and correct, not a gap:** a GPU dispatch
    costs an upload + readback, so a _single_ typed op (`sin(xs)`) is transfer-dominated
    and would be _slower_ on the GPU than JS/WASM. The GPU only wins where the work
    amortizes that transfer — a fused chain, or a large matmul — and those are
    standalone functions. Wiring every typed function to a GPU path would improve the
    number and degrade the library.

  Detected via a `*GpuDispatch` bridge or a direct GPU backend/device reference
  (`GPUBackend` / `gpuMatrixBackend` / `getGpuDevice`)

**Features:**

- Scans `.ts` files under `src/` and `.mts` modules at workspace roots. Relative
  `.mjs` imports resolve to their `.mts` sources. Colocated tests and specs count
  as test consumers.
- Parses imports and exports — including bare side-effect `import '…'`, inline
  `import('…')` type expressions, and npm-scoped workspace imports
- Starts the graph at `src/index.ts` or `index.mts`, exported subpaths, CLI binaries,
  tsdown entries and secondary TypeScript builds. For flat ESM packages, the generator
  reads literal esbuild entry points from `build.mjs` without running the script.
- Categorizes files into logical modules
- Detects circular dependencies
- Reports dormant files (orphaned vs test-only) and unused exports
- Generates statistics (file count, export count, etc.)
- Produces both human-readable Markdown and machine-readable JSON
- Fully typed TypeScript for type safety

**Generated Documentation Includes:**

- External dependencies (npm packages)
- Node.js built-in dependencies
- Internal dependencies (relative imports)
- Exported classes, interfaces, functions, constants
- Circular dependency analysis
- Visual dependency graph (Mermaid diagram)
- Summary statistics

## Adding New Tools

1. Create a new `.ts` file in this directory
2. Add a corresponding npm script in `package.json`
3. Document the tool in this README
4. Run typecheck before committing: `npm run typecheck`
