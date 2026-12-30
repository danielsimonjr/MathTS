# Browser calculation and preview workers

The browser Workbench runs calculations on the device. Opening a workbook can
start a diagram or formula preview. Only a run sends cells to the evaluator.
The host asks for confirmation before running an MDZ archive.

## Running a calculation

The browser uses the same Workbook executor, cell handlers, dependency graph,
result formatting and incremental cache as the desktop app. **Run cell**
includes the selected cell’s dependencies. Subsequent runs can reuse unchanged
results in a warm worker. Editing an input invalidates dependent results.
A new worker starts with an empty cache. Closing a file releases its session.

The default backend is JavaScript with double precision. WebAssembly uses
`mathts-as.wasm` and its integrity manifest beside the worker, including
when the service worker serves a previously installed copy offline. WebGPU
requires a compatible browser and adapter. Supported WebGPU kernels can use
single precision. Check the active backend and fallback reason in Settings
or the status bar if the browser cannot use the selected backend.

The browser can run two calculations concurrently. **Stop** terminates the
selected run’s worker, so a synchronous computation can be interrupted without
cancelling a run in another tab. A worker request times out after 30 seconds.
The result budget is 4 MiB. Browsers manage worker memory themselves. They do
not expose the desktop worker’s V8 heap limit, and a memory-constrained device
can stop a large job earlier. Use **Run cell** to reduce the calculation.

## Tools

- Unit conversion uses a separate worker and the same case-sensitive unit
  catalog and dimension checks as the desktop app.
- Equation previews accept up to 2,048 characters of MathTS source. A worker
  parses the expression, converts it to MathML and draws it with SciEngJS.
  The page decodes the sanitized SVG as an image and rasterizes it at twice
  its display size. The PNG is limited to 4 million pixels and 1 MiB. If a
  preview fails, the source remains editable.
- Dependency graphs use Graphviz in a separate worker. The browser supports
  SVG output with at most 64 KiB of DOT input and 1 MiB of sanitized SVG.
  The desktop app also supports PNG graph rendering.

## Build and tests

After building the workspace packages, run `bun run build:web` and
`bun run test:web` from `workbench/`. Serve the output from a secure origin
or localhost for service workers and WebGPU. Keep all worker scripts,
`mathts-as.wasm` and `wasm-manifest.json` beside the page when deploying
under a path prefix.

The browser build limits workbook imports to the required modules and loads
the function library in the calculation worker. Nested worker creation is
disabled in the worker bundles. The integration tests run bundled workers
with browser-style messaging, local test assets and no Node process or
Buffer globals. Separate lifecycle tests exercise cancellation, timeout,
message ordering and recovery after a worker stops.
