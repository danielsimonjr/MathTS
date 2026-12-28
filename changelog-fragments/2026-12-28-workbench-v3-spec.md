### Added

- **MathTS Workbench v3.0.0 Specification**:
  - **`.mtsw` v2.0 format extensions**: backward-compatible v2.0 support adding `tensor` (Einstein-summation contraction), `import`, and `export` cells, `metadata.bibliography`, `runtime.backend` / `parallel` / `coordinates`, per-cell `display` metadata, rich `renderer: fourjs | sciengjs` visualization specs, and CST-preserving YAML updates (`updateWorkbookCst`).
  - **Reactive computation & acceleration controls**: pluggable `ICellHandler` / `CellHandlerRegistry`, compiled expression LRU cache, parallel topological DAG wave scheduling, per-session incremental worker caching, zero-copy `ArrayBuffer` TypedArray transfers, `MATHTS_BACKEND` / Settings backend selector (`js` / `wasm` / `webgpu`) with live diagnostics, and optional per-cell timing display.
  - **SciEngJS & Graphviz integration**: persistent warm preview and diagram worker pool (`SciEngRenderPool`), SHA-256 LRU caching, live offline dependency graph rendering (`renderDependencyGraph` via `@viz-js/viz`), inline equations, and SMILES/MOL chemistry & Manifold CAD rendering.
  - **FourJS interactive 3D pipeline, UI shell & canonical exports**: automatic `WebGPU -> WebGL -> Canvas2D -> SVG` backend negotiation, declarative builders for surfaces, parametric surfaces, 3D curves, vector fields, tensor glyphs, and spacetime diagrams, interactive orbit/pan/zoom viewport, retained FourJS-UI Visualization Pane / Export Picker / Backend Controls, and canonical `.gltf`, `.glb`, `.usda`, and `.svg` scene exporters.
  - **Multi-format I/O**: desktop **Export & I/O formats** picker wired to fast in-process HTML, LaTeX (standalone & fragment), Jupyter (`.ipynb`), JSON, Graphviz DOT, and Mermaid exporters plus PDF, Lean 4, and structured JSON/YAML workbook import.

### Performance

- Eliminated YAML serialize/re-parse round-trips on `DesktopHost.run()` via direct structural validation (`validatedWorkbook`) and compiled expression caching (warm 52-cell full run: 6.66 ms -> 1.34 ms, 5.0x faster; single leaf: 6.56 ms -> 0.54 ms, 12.1x faster).
- Replaced per-call worker cold-boot in `preview()` with a warm persistent worker, zero-copy `ArrayBuffer` transfer, and SHA-256 LRU cache (warm distinct equations: 2,521.6 ms -> 714.1 ms, 3.5x faster; cached repeat: 2,618.6 ms -> 0.01 ms).
- Moved static HTML, LaTeX, Jupyter, JSON, DOT, and Mermaid exports in-process (starter HTML export: 2,161.5 ms -> 5.27 ms, 410x faster).
