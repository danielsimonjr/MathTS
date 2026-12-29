# @danielsimonjr/mathts-workbench

[Open MathTS Workbench](https://danielsimonjr.com/MathTS/Workbench/) · [Desktop releases](https://github.com/danielsimonjr/MathTS/releases?q=mathts-workbench) · [Installation guide](https://github.com/danielsimonjr/MathTS/blob/main/workbench/USER_GUIDE.md#1-getting-started--window-layout)

Edit and run scientific workbooks on your device in a browser, as an installed web app or in the Electron desktop app. Open the same YAML (`.mtsw`) and MDZ (`.mdz`) files in each. Review the stored results and source before choosing **Run cell** or **Run all**. The npm package also provides a headless Node API.

- **[GUI User Guide](https://github.com/danielsimonjr/MathTS/blob/main/workbench/USER_GUIDE.md)** — Walkthrough of the browser and desktop interfaces, cells, scientific tools, keyboard shortcuts, and export workflow.
- **[Architecture Specification](https://github.com/danielsimonjr/MathTS/blob/main/docs/Architecture/Workbook/MATHTS_WORKBENCH_SPECIFICATION.md)** — File formats, FourJS UI, SciEngJS rendering and the two runtime hosts.
- **[Design Notes](https://github.com/danielsimonjr/MathTS/blob/main/workbench/DESIGN.md)** — UI layout, safety boundaries, and implementation plan ([tracking issue #3172](https://github.com/danielsimonjr/MathTS/issues/3172)).
- **[Workbook Library & CLI](https://github.com/danielsimonjr/MathTS/blob/main/workbook/README.md)** — Independent headless `@danielsimonjr/mathts-workbook` runtime and `mtsw` CLI.

---

## Overview

Workbench is a workspace package (`workbench/`) in the MathTS monorepo. It builds on top of the core MathTS libraries:

- **`@danielsimonjr/mathts-workbook`** — `.mtsw` YAML parsing, serialization, dependency graph / cycle detection, verified MDZ archives and atomic saves (`readDocument`, `saveDocument`), reactive expression evaluation (`createExecutor`, `formatResult`), and static HTML report export.
- **`@danielsimonjr/mathts-core`**, **`@danielsimonjr/mathts-expression`**, **`@danielsimonjr/mathts-functions`** — Unit conversions, expression parsing, and Presentation MathML generation.
- **`@danielsimonjr/sciengjs`** — Offline rendering of equations, dependency graphs, chemical structures and CAD diagrams.
- **`@danielsimonjr/fourjs-core`** and **`@danielsimonjr/fourjs-ui`** — Command events, library tabs, keypad, visualization pane, export picker and backend controls. Workbench bundles the editor from `@danielsimonjr/fourjs-ui/editor`, a subpath of FourJS UI 0.4.0.
- **FourJS scenes and rendering** — Workbench imports `@danielsimonjr/fourjs-geometry`, `@danielsimonjr/fourjs-materials`, `@danielsimonjr/fourjs-math`, `@danielsimonjr/fourjs-scene` and `@danielsimonjr/fourjs-render` directly, alongside `@danielsimonjr/fourjs-render-webgpu`, `@danielsimonjr/fourjs-render-webgl`, `@danielsimonjr/fourjs-render-canvas` and `@danielsimonjr/fourjs-render-svg`.

`@danielsimonjr/mathts-workbook` and its `mtsw` CLI operate independently for headless and terminal workflows. `@danielsimonjr/mathts-workbench` provides the shared editor and host interfaces while keeping `electron` as an **optional** peer dependency so programmatic Node consumers never have to install Electron.

### Key Capabilities

- **Multi-tab worksheet editor** supporting `.mtsw` v1.0 (`code`, `test`, `data`, `equation`, `markdown`, `visualization`) and `.mtsw` v2.0 (`tensor` Einstein summation, `import`, `export`) cells, explicit cell dependencies, transitive downstream invalidation (`Stale` indicators), and up to 100 steps of per-tab undo/redo history.
- **Notebook and Source views** share the same cells, run controls and undo history. Notebook displays inline equations and formatted notes. Source provides a FourJS editor for the selected cell, with MathTS completions, hover help, find and replace. **Navigator** links direct inputs and dependents, searches the workbook and lists problems.
- **Explicit, isolated, incremental execution** — Opening either format displays stored values without running any cells. A browser worker or desktop Node worker runs the selection and its prerequisites or the whole workbook. Both hosts support incremental execution, per-cell timings, cancellation and backend preferences (`JS (f64)`, `WASM` and `WebGPU (f32)`). Hardware and browser support determine the active backend.
- **Scientific tools & FourJS visualization** — Searchable **Functions**, **Constants**, and **Units** library, scientific keypad (initially collapsed), allowlisted unit converter, and a collapsible pane opened with **Graph** (`Output | Graph | 3D View`) combining local Graphviz dependency diagrams with an interactive FourJS 3D viewport (`WebGPU → WebGL2 → Canvas 2D → SVG`) and `.gltf`/`.glb`/`.usda`/`.svg` scene export. **3D View** and these exports currently use a sample surface, independent of the selected cell. In **Graph**, choose SVG for the displayed dependency diagram or DOT for its Graphviz source.
- **Desktop SciEngJS rendering pool** — Warm persistent workers with SHA-256 LRU caching and zero-copy `ArrayBuffer` transfers render MathML equations (PNG/SVG), Graphviz `.dot` diagrams, SMILES/MOL chemistry, and Manifold CAD locally without evaluating expressions or touching the network.
- **Multi-format I/O & local file handling** — Export static HTML, LaTeX (standalone or fragment), Jupyter (`.ipynb`), JSON, Graphviz DOT, Mermaid and Lean 4. Print a report to PDF in the browser or compile PDF with LaTeX on desktop. Convert v1 workbooks to MDZ and import structured JSON/YAML workbooks.
- **Hardened Electron sandbox** — Renderer runs with `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`, `webSecurity: true`, strict Content-Security-Policy, a minimal `window.workbench` preload bridge, and per-frame IPC sender validation. The renderer receives opaque file tokens. The build pins the editor's style element to the SHA-256 hash of `EDITOR_BASE_CSS`. The policy permits local scripts and inline style attributes for layout. Remote scripts and dynamic script evaluation remain blocked.

---

## Prerequisites

The [web app](https://danielsimonjr.com/MathTS/Workbench/) requires a modern browser with JavaScript enabled. Desktop downloads include Electron. The following requirements apply to developers and npm users.

- **Node.js** `>=22.12` (CI runs Node 24).
- **Bun** `>=1.4.2` (the monorepo pins `bun@1.4.2` in the root `package.json`) — required when developing inside the MathTS monorepo checkout.
- **Electron** `^45.8.2` (pinned to `45.8.2` in `devDependencies`) — required only for launching the desktop window or running the Playwright smoke suite; optional for programmatic Node API usage.

### Operating System Notes

- **Windows & macOS**: Requires a standard desktop session supported by Electron. Launching the app or running `smoke` opens a native window.
- **Linux**: Desktop sessions require GTK 3, NSS, and the standard Electron runtime libraries, running as an ordinary user with Chromium sandbox support.
  - **Headless / CI**: On Linux (`process.platform === 'linux'`), `smoke.mjs` automatically launches Electron with `--ozone-platform=headless` and `--screen-info={1360x940}`. No `xvfb-run` wrapper is required (see [`.github/workflows/workbench.yml`](https://github.com/danielsimonjr/MathTS/blob/main/.github/workflows/workbench.yml)).
- **Electron download for developers** — The first launch downloads the pinned Electron binary if needed. If interrupted, run `bunx install-electron` from the workspace with Electron installed.

---

## Installation

### Browser and offline web app

Open [MathTS Workbench](https://danielsimonjr.com/MathTS/Workbench/) and choose **Install**. Select **Install web app** when offered. On iPhone or iPad, use **Share → Add to Home Screen** in Safari. Wait for **Ready offline** before disconnecting. The offline cache holds the application. Save each workbook to keep your changes.

Workbench processes local files and calculations on your device. If **Save** reports **Download requested**, check your downloads for the new copy. See [browser file handling](https://github.com/danielsimonjr/MathTS/blob/main/workbench/USER_GUIDE.md#browser-file-handling) for save permissions, conflicts and limits.

### Desktop downloads

Choose **Install → Desktop app** in the web app or visit [Workbench releases](https://github.com/danielsimonjr/MathTS/releases?q=mathts-workbench). Select the Windows x64 installer (`.exe`), the Apple silicon or Intel macOS disk image (`.dmg`), or the Linux x64 archive (`.tar.gz`). Compare the file's SHA-256 digest with `SHA256SUMS` from the same release. Windows builds are unsigned and macOS builds lack notarization. If your system blocks the app, use the web app. The [installation guide](https://github.com/danielsimonjr/MathTS/blob/main/workbench/USER_GUIDE.md#desktop-downloads) lists the files and verification commands.

### Monorepo Checkout

Run from the repository root:

```sh
bun install --frozen-lockfile
bunx turbo run build --filter=@danielsimonjr/mathts-workbench
```

To build the entire monorepo (including all packages and WASM):

```sh
bun install --frozen-lockfile
bun run build
```

### Standalone / Package Installation

Install `@danielsimonjr/mathts-workbench` with `electron` to use the desktop application and `mathts-workbench` CLI:

```sh
npm install @danielsimonjr/mathts-workbench electron@45.8.2
# or with Bun:
bun add @danielsimonjr/mathts-workbench electron@45.8.2
# or globally for the CLI:
npm install -g @danielsimonjr/mathts-workbench electron@45.8.2
```

To use only the programmatic Node API (without the desktop GUI), omit `electron`:

```sh
npm install @danielsimonjr/mathts-workbench
```

For TypeScript projects, install `@types/node` as a development dependency. With TypeScript 7, include `"types": ["node"]` in `compilerOptions` so declarations using `Buffer` resolve.

---

## Building

### Via Turborepo (Repository Root)

Builds upstream workspace dependencies (`^build`) before compiling `workbench`:

```sh
# Standard build (with sourcemaps)
bunx turbo run build --filter=@danielsimonjr/mathts-workbench

# Minified production build
bunx turbo run build:prod --filter=@danielsimonjr/mathts-workbench
```

### Build and serve the web app

After building the workspace dependencies as above, run these commands from the repository root. This local server example uses Python 3.

```sh
cd workbench
bun run build:web
bun run test:web
python3 -m http.server 8080 --bind 127.0.0.1 --directory web/dist
```

Open `http://127.0.0.1:8080/` in your browser. For deployment, serve all of `workbench/web/dist/` under one HTTPS directory so the workers, WebAssembly, manifest and service worker resolve together. The reference site build (`bun run docs:site` from the repository root) places the app under `site/Workbench/`. See [browser runtime notes](https://github.com/danielsimonjr/MathTS/blob/main/workbench/web/RUNTIME.md) for worker tests, backend support and limits.

### Direct Build Script (`workbench/`)

From inside `workbench/`:

```sh
node build.mjs           # same as `bun run build`
node build.mjs --minify  # same as `bun run build:prod`
```

To remove build artifacts:

```sh
bun run --filter @danielsimonjr/mathts-workbench clean
```

### Build Outputs (`dist/`)

`build.mjs` runs `esbuild` and then invokes `tsc -p tsconfig.dts.json` to emit TypeScript declarations. It produces:

| Artifact(s)                           | Source                                                          | Format / Target                                                                                                        |
| ------------------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `dist/index.js` (+ `.map`)            | `index.mts`                                                     | ESM, Node 22, external packages — programmatic Node API (`exports["."].import`)                                        |
| `dist/cli.js` (+ `.map`)              | `cli.mts`                                                       | ESM, Node 22, external packages, `#!/usr/bin/env node` banner (`bin.mathts-workbench`)                                 |
| `dist/main.mjs` (+ `.map`)            | `main.mts`                                                      | ESM, Node 22, external packages — Electron main process                                                                |
| `dist/document-worker.mjs` (+ `.map`) | `document-worker.mts`                                           | ESM, Node 22, external packages — workbook I/O, snapshot validation and archive processing                             |
| `dist/worker.mjs` (+ `.map`)          | `worker.mts`                                                    | ESM, Node 22, external packages — calculation `worker_threads` entry                                                   |
| `dist/preview-worker.mjs` (+ `.map`)  | `preview-worker.mts`                                            | ESM, Node 22, external packages — warm SciEngJS equation preview worker                                                |
| `dist/scieng-worker.mjs` (+ `.map`)   | `scieng-worker.mts`                                             | ESM, Node 22, external packages — warm SciEngJS multi-format worker (MathML, Graphviz DOT, SMILES/MOL, CAD)            |
| `dist/*.test.mjs` (+ `.map`)          | `*.test.mts`                                                    | ESM, Node 22 — compiled unit test files (excluded from published package)                                              |
| `dist/preload.cjs` (+ `.map`)         | `preload.mts`                                                   | CJS, Node 22 — Electron sandboxed preload bridge                                                                       |
| `dist/renderer.js` (+ `.map`)         | `renderer.mts`                                                  | ESM, Chrome 130, bundled — browser renderer script                                                                     |
| `dist/index.html`                     | `index.html`                                                    | Renderer shell with the FourJS stylesheet hash inserted at build time                                                  |
| `dist/*.css`                          | `workbench.css`, `library.css`, `notebook.css`, `navigator.css` | Local stylesheets copied from `workbench/`                                                                             |
| `dist/*.d.ts`                         | Emitted via `tsconfig.dts.json`                                 | Type declarations with `./*.js` specifiers for NodeNext and bundler resolution. `dist/index.d.ts` is the public entry. |

Type declaration generation runs automatically as part of `node build.mjs` (there is no separate `build:types` script).

### Typechecking & Linting

```sh
bunx turbo run typecheck --filter=@danielsimonjr/mathts-workbench
bun run --filter @danielsimonjr/mathts-workbench lint
bun run --filter @danielsimonjr/mathts-workbench lint:fix
```

`typecheck` runs `tsc -p tsconfig.json` with `strict: true` across all `*.mts` files.

---

## Running / Launching

### From a Monorepo Checkout

Ensure workspace dependencies are built first, then run the `start` script (`bun run build && electron dist/main.mjs`):

```sh
bun run --filter @danielsimonjr/mathts-workbench start
```

### Via the `mathts-workbench` CLI

The package exposes a `mathts-workbench` binary pointing to `dist/cli.js`:

```sh
npx mathts-workbench
# or with Bun:
bunx mathts-workbench
# or from a built checkout:
node workbench/dist/cli.js
```

**CLI behavior and arguments (`cli.mts` & `main.mts`):**

- `cli.mts` locates the installed `electron` executable via `require('electron')` and spawns `electron dist/main.mjs ...process.argv.slice(2)` with inherited stdio. If `electron` is not installed, it prints an error message and exits with status `1`.
- `main.mts` does **not** define custom flags (such as `--help` or `--version`) or open positional workbook paths from `process.argv`. Any extra arguments passed to `mathts-workbench` are forwarded directly to the Electron/Chromium executable (for example, `--user-data-dir=/tmp/workbench-profile` or `--ozone-platform=headless` on Linux).
- The desktop window always launches with the built-in **Getting started** starter workbook (with cached outputs). Open local `.mtsw` or `.mdz` files (such as [`examples/lightspeed.mtsw`](https://github.com/danielsimonjr/MathTS/blob/main/examples/lightspeed.mtsw)) via **Open** (`Ctrl/⌘ + O`).

### Explore the starter notebook

In **Getting started**, select `sum` and open **Source**. Hover over `n` to see its role as a cell input. Use **Suggest** to insert a catalog function or a declared input. In a quantity such as `12 m/s to` followed by a space, suggestions include compatible targets such as `km/h`. These hints and the offline equation preview leave the workbook unevaluated.

Choose **Navigator** and follow **Used by** to `root`. Its expression `sqrt(sum)` can use `sum` because **Cell settings → Depends on** lists it. To use `n` directly too, change the list to `sum, n`. Entering an identifier never adds a dependency. **Run cell** visits all prerequisites, while only direct inputs are in scope. **Problems** shows missing inputs, evaluation errors and failed tests.

### Opening and sharing MDZ workbooks

New tabs suggest a v1.0 MDZ archive on first save. To default to YAML on desktop, set `MATHTS_WORKBOOK_DEFAULT_FORMAT=mtsw` before launching Workbench. **Save** retains the linked format. Use the arrow beside **Save** and choose **Save as MDZ (.mdz)…** to create a v1.0 workbook archive or **Save as YAML (.mtsw)…** to recover the source in a new file. Both options preserve the original. Where the browser only offers downloads, each save requests a fresh copy.

Existing MDZ archives use the workbook v1 profile. To enable `tensor`, `import` and `export` cells, save a v1.0 YAML copy first and choose **Upgrade workbook to .mtsw v2.0** in **Settings**. The upgrade action is hidden for MDZ tabs. Version 2.0 workbooks can only be saved as YAML.

Opening an archive checks its profile, digests and static preview. Anyone can create an archive that passes these checks. Review the source before choosing **Run once** for each calculation. Reopened MDZ tests show **Not run**. Static MDZ reports flag stored values as potentially stale and leave test badges neutral.

Before sharing a copy, review comments, metadata, errors, outputs and cell contents. See the [file and recovery guide](https://github.com/danielsimonjr/MathTS/blob/main/workbench/USER_GUIDE.md#9-opening-and-saving-workbooks) for exact extraction and reduced copies.

### Quick Keyboard Shortcuts

Some browser and system shortcuts take precedence. Use the on-screen controls or the **File** menu on small screens.

| Shortcut                   | Action                                                                                                                                |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `Ctrl/⌘ + N, O, S, W`      | New, open, save, or close tab                                                                                                         |
| `Ctrl/⌘ + Shift + S`       | Save a copy in the current format                                                                                                     |
| `Ctrl/⌘ + E`               | Switch between Notebook and Source for the selected cell                                                                              |
| `Ctrl/⌘ + P`               | Search Navigator by ID, cell type, source, diagnostic or row (e.g. `#3`)                                                              |
| `Ctrl + Space`             | Request suggestions in a MathTS expression in Source                                                                                  |
| `Ctrl + F`, `Ctrl + H`     | Find or replace text within the current Source cell                                                                                   |
| `F1`, `F6`                 | Open the Source command palette or focus the Source toolbar                                                                           |
| `Ctrl/⌘ + Enter`           | Run selected cell and its prerequisites                                                                                               |
| `Ctrl/⌘ + Shift + Enter`   | Run all cells                                                                                                                         |
| `Ctrl/⌘ + Z, Shift + Z, Y` | Undo or redo a worksheet edit                                                                                                         |
| `Escape`                   | Clear Navigator search or close the panel when focused there. Elsewhere, dismiss a dialog or library drawer, or stop the current run. |

See the [GUI User Guide](https://github.com/danielsimonjr/MathTS/blob/main/workbench/USER_GUIDE.md) for the full walkthrough.

---

## Testing & Smoke Tests

### Web app tests

Run `bun run build:web` followed by `bun run test:web` from `workbench/`. The test script checks the browser TypeScript sources, runs the worker and file-handling tests, and uses Playwright with Electron's Chromium for a smoke test under `/MathTS/Workbench/`. The smoke test exercises the web app without the desktop preload bridge. Electron is a test dependency here. Visitors only need a browser.

### Desktop installer checks

The [installer workflow](https://github.com/danielsimonjr/MathTS/blob/main/.github/workflows/workbench-installers.yml) prepares the application and its dependencies, then builds and launches each package on its target platform. Pull requests produce test artifacts. The release workflow uses the tagged Workbench source for the four downloads and `SHA256SUMS`. The website displays direct links after all five files are available for its Workbench version.

### Typecheck and Unit Tests

```sh
bunx turbo run typecheck test --filter=@danielsimonjr/mathts-workbench
```

Both `test` and `test:coverage` in `workbench/package.json` execute `node run-tests.mjs`. `run-tests.mjs` discovers all compiled `dist/*.test.mjs` files (build first) and runs them via Node's built-in test runner (`node --test`):

| Test file                  | Coverage                                                                                                                                                                                      |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `host.test.mts`            | File worker concurrency and timeouts, token release, disk conflicts, YAML normalization, v2.0 workbooks, multi-format export, structured import, Graphviz & 3D scene export, backend controls |
| `model.test.mts`           | Tab state, stale and cancelled runs, typed outputs, MDZ test verdicts, undo and redo                                                                                                          |
| `compute-v2.test.mts`      | `.mtsw` v2.0 validation, `validatedWorkbook`, incremental per-session worker caching, tensor/import/export execution, zero-copy `Float64Array` transfer                                       |
| `diagram.test.mts`         | Warm `SciEngRenderPool`, inline SVG/PNG equations, live dependency graph DOT rendering, SMILES/MOL chemistry, Manifold CAD, SVG/PNG sanitization                                              |
| `export-io.test.mts`       | Fast in-process HTML/TeX/Jupyter/JSON/DOT/Mermaid exports, CLI PDF/Lean exports, MDZ trust enforcement, structured JSON/YAML import, `AbortSignal`                                            |
| `scene3d.test.mts`         | FourJS backend negotiation (`WebGPU→WebGL→Canvas→SVG`), 6 scientific 3D scene builders (`surface`, `parametric`, `curve3d`, `vectorField`, `tensorGlyph`, `spacetime`), headless SVG          |
| `scene-export.test.mts`    | Canonical `.gltf` 2.0 JSON, `.glb` binary glTF, `.usda` OpenUSD ASCII, and `.svg` scene exporters plus canonical format decision tree                                                         |
| `library.test.mts`         | `catalog`, `unitGroups`, `validPair`, `conversionValue`, `keypadRows`, `insertion`, and evaluation of every offered library example against the real executor                                 |
| `preview.test.mts`         | `preview` validation, concurrency guard, warm worker + LRU cache, non-evaluating MathML-to-PNG rendering, and external workspace resolution checks                                            |
| `mathts-language.test.mts` | MathTS tokenization, scoped completions, contextual units and hover help                                                                                                                      |
| `outline.test.mts`         | Navigator search, dependency links, missing inputs, stale results and MDZ test status                                                                                                         |
| `typeset.test.mts`         | Preview ordering, cancellation and recovery from rendering errors                                                                                                                             |

To run a single compiled test file directly after building:

```sh
node --test workbench/dist/model.test.mjs
```

### Electron Smoke Test

```sh
bun run --filter @danielsimonjr/mathts-workbench smoke
```

The `smoke` script runs `bun run build && node smoke.mjs`. It launches the built Electron app (`dist/main.mjs`) through Playwright (`_electron`) with a disposable temporary `--user-data-dir` profile:

- Stubs only native OS dialogs (`showOpenDialog`, `showSaveDialog`, `showMessageBoxSync`) while exercising the real preload bridge, workers, filesystem I/O, and HTML export.
- Verifies Electron `webPreferences` (`sandbox: true`, `nodeIntegration: false`, `contextIsolation: true`, `webSecurity: true`) and renderer isolation (`window.require`, `window.process`, `window.open`).
- Tests equation preview PNG decoding, editing and stale invalidation, single-cell and full runs, `Ctrl+S` save and disk verification, static HTML export, library search/insertion, keypad entry, unit conversion, Markdown cell execution, undo/redo, tab/window close prompts, and compact layout (`820×620`).

### Installed package tests

The Workbook desktop workflow installs the packed packages in a clean directory on Linux, macOS and Windows. `installed-workbook.mjs` exercises the workbook API, CLI and sessions. `installed-workbench.mjs` uses `DesktopHost` without Electron to create, reopen and edit an MDZ archive. It checks that the shipped document worker saves the edit and keeps the document ID.

---

## Configuration

### Environment Variables

| Variable                                                       | Used by                                   | Description                                                                                                                                      |
| -------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `WORKBENCH_SCREENSHOT`                                         | `smoke.mjs`                               | Optional output path (e.g., an absolute `.png` path). When set during `smoke`, captures a screenshot of the initial desktop window to that path. |
| `ELECTRON_RUN_AS_NODE`                                         | `export-io.mts` (set internally to `'1'`) | Runs the workbook CLI under Node for PDF, Lean and supported live exports. Static HTML runs in-process.                                          |
| `MATHTS_BACKEND`                                               | Workbook `configureBackend()`             | Default backend (`js`, `wasm` or `webgpu`) when no explicit preference is supplied.                                                              |
| `APPDATA`, `LOCALAPPDATA`, `XDG_CONFIG_HOME`, `XDG_CACHE_HOME` | `turbo.json` (`passThroughEnv`)           | Forwarded into `@danielsimonjr/mathts-workbench#test` and `#test:coverage` tasks for platform config and cache directories.                      |

### `bunfig.toml`

`workbench/bunfig.toml` configures:

```toml
[run]
bun = false
```

This keeps `workbench` scripts executing under real Node.js instead of Bun's Node compatibility layer. The unit tests depend on `node:test` and `node:worker_threads` (including `resourceLimits` and `ELECTRON_RUN_AS_NODE=1`), and `smoke.mjs` launches Electron via Playwright.

### Host, Worker, and UI Limits

| Setting / Limit                    | Value                                                                                                                                                             | Source                                                                                     |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Calculation and CLI export timeout | `30_000` ms by default. The `DesktopHost` constructor accepts an override.                                                                                        | `host.mts` and `export-io.mts`                                                             |
| Max concurrent runs per host       | `2` active runs (`1` idle worker kept warm)                                                                                                                       | `host.mts`                                                                                 |
| Calculation worker heap limit      | `maxOldGenerationSizeMb: 512`                                                                                                                                     | `host.mts` (`spawn()`)                                                                     |
| File worker                        | One request per window, `maxOldGenerationSizeMb: 512`. Open and preparation each have a fixed 30-second limit. Writes have no timeout.                            | `documents.mts`, `document-worker.mts`                                                     |
| Max workbook / result size         | `4 MiB` (`4 * 1024 * 1024` bytes)                                                                                                                                 | `documents.mts` (decoded source and serialized snapshots), `worker.mts` (serialized reply) |
| Supported workbook versions        | YAML (`.mtsw`) v1.0 and v2.0, MathTS MDZ (`.mdz`) workbook v1.0 only                                                                                              | `documents.mts` and `host.mts`                                                             |
| Equation preview source limit      | `2,048` characters, one preview at a time                                                                                                                         | `preview.mts`                                                                              |
| Equation preview worker limit      | `30_000` ms outer timeout, `maxOldGenerationSizeMb: 384`                                                                                                          | `preview.mts`                                                                              |
| SciEngJS render limits             | `allowNetwork: 'none'`, `scale: 2`, `maxMathChars: 32_768`, `maxSourceBytes: 65_536`, `maxMemoryMb: 192`, `timeoutMs: 12_000`; PNG ≤ `1 MiB` and ≤ `4,000,000` px | `preview-worker.mts`                                                                       |
| Desktop window geometry            | Initial up to `1360×940` (clamped to work area), minimum `820×620`, `useContentSize: true`, `autoHideMenuBar: true`                                               | `main.mts`                                                                                 |
| Undo history depth                 | `100` frames per `Sheet`                                                                                                                                          | `model.mts`                                                                                |
| Local renderer preferences         | `localStorage` keys `precision` (`5`, `8`, `12` or `0` for full precision), `angle` (`Radians` or `Degrees`), `backend` and `showTiming`                          | `renderer.mts`                                                                             |

---

## Programmatic Node API

`@danielsimonjr/mathts-workbench` exports a pure-Node API from `index.mts` (`./dist/index.js`, types `./dist/index.d.ts`). Importing it does **not** load Electron.

### Host & File Capabilities (`host.mts`)

#### `DesktopHost`

Implements `Workbench`. Owns document capability tokens, file validation, worker lifetimes, scientific rendering, structured import, workbook and scene exports, backend controls and unit conversions for one session or window.

Await each file operation. A concurrent request to the same file worker rejects with `Wait for the current file operation to finish.` This can also happen while a PDF or Lean export writes its temporary workbook. Calculations and equation previews use separate workers.

Call `host.dispose()` when the session ends. It stops pending reads and preparation. A write already underway can finish and release its file lock. A released token stays invalid even if the write succeeds.

```ts example
export type SaveDialogExtension =
  | 'mtsw'
  | 'mdz'
  | 'html'
  | 'tex'
  | 'pdf'
  | 'ipynb'
  | 'json'
  | 'lean'
  | 'dot'
  | 'mmd'
  | 'gltf'
  | 'glb'
  | 'usda'
  | 'svg';

/** Native file dialog callbacks supplied by the Electron window or test harness. */
export interface Dialogs {
  open(): Promise<string | undefined>;
  openStructured?(): Promise<string | undefined>;
  save(name: string, extension: SaveDialogExtension): Promise<string | undefined>;
  confirmNormalize?(name: string): Promise<boolean>;
  confirmRun?(name: string): boolean;
}

export class DesktopHost implements Workbench {
  constructor(dialogs: Dialogs, timeoutMs?: number); // default timeoutMs = 30_000

  get hasChanges(): boolean;

  preview(source: string): Promise<string>;
  open(): Promise<OpenFile | null>;
  save(file: SaveFile): Promise<{ token: string; name: string } | null>;
  exportHtml(workbook: Workbook, token?: string): Promise<boolean>;
  exportFormat(workbook: Workbook, format: ExportFormat, token?: string): Promise<boolean>;
  exportScene(spec: Scene3DSpec, format: SceneExportFormat, title?: string): Promise<boolean>;
  importStructured(): Promise<OpenFile | null>;
  renderGraph(
    cells: Cell[],
    statuses?: Record<string, CellGraphStatus>,
    format?: 'svg' | 'png'
  ): Promise<GraphRenderReply>;
  renderDiagram(spec: SciEngDiagramSpec, format?: 'svg' | 'png'): Promise<DiagramRenderReply>;
  configureBackend(preference: WorkbookBackendPreference): Promise<BackendDiagnostics>;
  backendDiagnostics(): Promise<BackendDiagnostics>;
  run(request: Run): Promise<RunReply>;
  cancel(id: string): Promise<void>;
  release(token: string): Promise<void>;
  dirty(count: number): void;
  convert(value: number, from: string, to: string): Promise<number>;

  dispose(): void;
}
```

#### `suggestedName`

Sanitizes a suggested base filename across POSIX and Windows rules (strips unsafe characters and trailing dots/spaces, caps at 128 characters, avoids Windows reserved device names like `CON`/`NUL`/`COM1`).

```ts example
export function suggestedName(name: string | undefined, fallback?: string): string;
// default fallback = 'Workbook'
```

### Document Model (`model.mts`)

#### `blank()` & `starter()`

Create default version `1.0` reactive MathTS workbooks:

```ts example
export function blank(): Workbook; // 1 empty code cell ('cell1')
export function starter(): Workbook; // 'Getting started' workbook with 6 pre-cached cells
```

#### `Sheet`

Per-tab headless document state with immutable undo/redo frames (max 100), transitive downstream invalidation, and asynchronous run reconciliation.

```ts example
export class Sheet {
  workbook: Workbook;
  name: string;
  token?: string;
  selected: string;
  results: Map<string, Result>;
  stale: Set<string>;
  running?: string;

  constructor(workbook: Workbook, name: string, token?: string);

  get dirty(): boolean;
  get cellChanges(): { from: string | null; to: string }[];
  get isArchive(): boolean;
  get isV2(): boolean;
  get canUndo(): boolean;
  get canRedo(): boolean;

  upgradeToV2(): void;
  edit(id: string, content: string): void;
  endEdit(): void;
  configure(id: string, update: { id: string; type: Cell['type']; dependsOn: string[] }): void;
  add(type: Cell['type']): string;
  move(id: string, delta: -1 | 1): void;
  remove(id: string): void;
  rename(title: string): void;

  undo(): void;
  redo(): void;

  snapshot(): Workbook;
  saved(token: string, name: string, source: Workbook): void;

  start(requestId: string, only?: string): Run;
  stop(requestId?: string): boolean;
  finish(requestId: string, reply: { ok: boolean; cells: Result[] }): boolean;
}
```

Read `sheet.isV2` to check the schema. `sheet.upgradeToV2()` is undoable and rejects MDZ tabs. For an archive, save the v1.0 source with `saveAs: true` and `format: 'mtsw'`, then call `sheet.saved` with the returned token, name and saved snapshot before upgrading.

Use `sheet.stop(id)` when handling a rejected run. It returns `false` if that run is no longer active and leaves any newer run alone. To stop a calculation yourself, capture `sheet.running`, stop that request on the sheet and pass its ID to `host.cancel(id)` to terminate the worker.

### Equation Preview (`preview.mts`)

Parses a MathTS expression (up to 2,048 characters) without evaluating it and renders an offline PNG data URL (`data:image/png;base64,...`) in an isolated worker thread. Only one preview can run at a time. `previewEquation` also supports sanitized inline SVG with `{ format: 'svg' }`.

```ts example
export function preview(source: string, signal?: AbortSignal): Promise<string>;
export function previewEquation(source: string, options?: PreviewOptions): Promise<string>;
export function disposePreviewWorker(): Promise<void>;
```

### Scientific Catalog & Helpers (`catalog.mts`)

```ts example
export interface UnitGroup {
  name: string;
  units: Readonly<Record<string, string>>;
}

export interface Entry {
  title: string;
  description: string;
  source: string;
  answer?: string;
}

export type Insertion = [source: string, start?: number, end?: number];

/** 15 compatible unit dimension groups (Information, Length, Mass, Time, Temperature, ...). */
export const unitGroups: readonly UnitGroup[];

/** Static categorized examples for Functions, Constants, and Units. */
export const catalog: Record<
  'Functions' | 'Constants' | 'Units',
  { name: string; entries: Entry[] }[]
>;

/** Four rows of [label, mathTsSource] pairs for the scientific keypad. */
export const keypadRows: [label: string, source: string][][];

/** Case-sensitive allowlist check confirming two unit symbols belong to the same UnitGroup. */
export function validPair(from: string, to: string): boolean;

/** Parses a finite signed decimal or scientific-notation string; returns undefined otherwise. */
export function conversionValue(text: string): number | undefined;

/** Computes inserted text and [start, end] selection range for the first argument (or value). */
export function insertion(source: string, degrees: boolean): Insertion;
```

### Contract Types (`contract.mts`)

```ts example
import type {
  BackendDiagnostics,
  Cell,
  CellResult,
  Workbook,
  WorkbookBackendPreference,
} from '@danielsimonjr/mathts-workbook';
import type {
  CellGraphStatus,
  ExportFormat,
  Scene3DSpec,
  SciEngDiagramSpec,
} from '@danielsimonjr/mathts-workbench';

export interface OpenFile {
  token: string;
  name: string;
  workbook: Workbook;
}

export interface SaveFile {
  token?: string;
  name: string;
  workbook: Workbook;
  saveAs: boolean;
  format?: 'mtsw' | 'mdz';
  cellChanges?: { from: string | null; to: string }[];
}

export type Result = Omit<CellResult, 'output'> & { output?: string; value?: unknown };

export interface Run {
  id: string;
  token?: string;
  workbook: Workbook;
  only?: string;
  backend?: WorkbookBackendPreference;
  parallel?: boolean;
  incremental?: boolean;
  sessionKey?: string;
  cachedOutputs?: Record<string, unknown>;
}

export interface RunReply {
  ok: boolean;
  cells: Result[];
  backend?: BackendDiagnostics;
  cachedCount?: number;
}

export interface GraphRenderReply {
  dot: string;
  data: string;
  mime: string;
  nodeCount: number;
  edgeCount: number;
  cached: boolean;
}

export interface DiagramRenderReply {
  data: string;
  mime: string;
  cached: boolean;
}

export type SceneExportFormat = 'gltf' | 'glb' | 'usda' | 'svg';

/** The only operations the sandboxed window can request. */
export interface Workbench {
  preview(source: string): Promise<string>;
  open(): Promise<OpenFile | null>;
  save(file: SaveFile): Promise<{ token: string; name: string } | null>;
  exportHtml(workbook: Workbook, token?: string): Promise<boolean>;
  exportFormat(workbook: Workbook, format: ExportFormat, token?: string): Promise<boolean>;
  exportScene(spec: Scene3DSpec, format: SceneExportFormat, title?: string): Promise<boolean>;
  importStructured(): Promise<OpenFile | null>;
  renderGraph(
    cells: Cell[],
    statuses?: Record<string, CellGraphStatus>,
    format?: 'svg' | 'png'
  ): Promise<GraphRenderReply>;
  renderDiagram(spec: SciEngDiagramSpec, format?: 'svg' | 'png'): Promise<DiagramRenderReply>;
  configureBackend(preference: WorkbookBackendPreference): Promise<BackendDiagnostics>;
  backendDiagnostics(): Promise<BackendDiagnostics>;
  run(request: Run): Promise<RunReply>;
  cancel(id: string): Promise<void>;
  release(token: string): Promise<void>;
  dirty(count: number): void;
  convert(value: number, from: string, to: string): Promise<number>;
}
```

For file-backed tabs, construct `new Sheet(file.workbook, file.name, file.token)` with the result of `host.open()`. Pass `sheet.start(...)` directly to `host.run`, and use `host.exportHtml(sheet.snapshot(), sheet.token)`. The token identifies the open file and its format. Omitting it treats the snapshot as a new workbook and skips MDZ-specific behavior.

For each MDZ run, `DesktopHost` calls `dialogs.confirmRun(name)` synchronously. If the callback is absent or declines, the run is cancelled. When converting formats, call `host.save` with `saveAs: true` and the desired `format`.

Pass `cellChanges: sheet.cellChanges` alongside `workbook: sheet.snapshot()` on both Save and Save As. The file worker applies explicit renames to the original source so a cell keeps its comments and display settings. A null `from` identifies a replacement that reuses a deleted ID. Save annotated renames individually before changing a cell’s contents. After a successful save, call `sheet.saved` with the returned token, name and the exact snapshot passed to `host.save`.

`Result.output` holds the formatted text. `Result.value` preserves plain data, including `NaN` and both infinities. A `Float64Array`, `Float32Array` or `Uint8Array` returned as a cell value stays typed on the result. `Sheet.finish` stores its elements in a plain array so the YAML output is a sequence. The worker copies shared rows independently so snapshots need no YAML aliases for them. Cyclic data and MathTS class instances use the formatted text instead.

### Usage Examples

#### Headless editing and execution with `Sheet` and `DesktopHost`

```ts node
import { DesktopHost, Sheet, starter } from '@danielsimonjr/mathts-workbench';

const host = new DesktopHost({
  open: async () => undefined,
  save: async () => undefined,
});

try {
  const sheet = new Sheet(starter(), 'Getting started');
  sheet.edit('n', '11'); // Marks n, sum, root, and check stale

  const request = sheet.start('run-1', 'sum'); // Run `sum` and its dependency `n`
  const reply = await host.run(request);
  sheet.finish('run-1', reply);

  console.log(sheet.results.get('sum')?.output); // "66"
  console.log(await host.convert(1, 'KiB', 'B')); // 1024
} finally {
  host.dispose();
}
```

#### Rendering an offline equation PNG preview

```ts node
import { preview } from '@danielsimonjr/mathts-workbench';

const controller = new AbortController();
const dataUrl = await preview('sqrt(a^2 + b^2)', controller.signal);
// dataUrl starts with "data:image/png;base64,"
```

#### Validating unit pairs and building keypad insertions

```ts node
import { conversionValue, insertion, validPair } from '@danielsimonjr/mathts-workbench';

validPair('KiB', 'B'); // true
validPair('m', 'kg'); // false
conversionValue('2.5e3'); // 2500
insertion('sin(pi / 2)', true); // ['sin(30 deg)', 4, 6]
```

---

## Project Structure

```text
workbench/
├── web/                  # Browser host, worker bundles, offline cache, manifest and mobile styles
├── desktop/              # Installer preparation, platform packaging and packaged app smoke tests
├── calculation.mts       # Calculation logic shared by desktop and web workers
├── index.mts             # Public pure-Node API entry point
├── cli.mts               # `mathts-workbench` CLI launcher spawning Electron on dist/main.mjs
├── main.mts              # Electron main process (window, security policy, dialogs, IPC)
├── preload.mts           # Sandboxed preload script exposing `window.workbench` via contextBridge
├── contract.mts          # Shared IPC & host types (`Workbench`, `OpenFile`, `SaveFile`, `Run`, `Result`)
├── host.mts              # `DesktopHost` (file tokens, workers, rendering, import, export, units)
├── documents.mts         # DocumentWorker, request types and workbook validation
├── document-worker.mts   # Worker thread for file reads, snapshot preparation and writes
├── worker.mts            # `worker_threads` workbook evaluator (createExecutor + plain IPC filtering)
├── preview.mts           # Worker wrapper (`preview`) managing timeout, abort, and concurrency
├── diagram.mts              # SciEngJS pool, diagram and dependency graph renderers
├── scieng-worker.mts        # Worker thread for scientific rendering
├── export-io.mts            # Structured import and document exports
├── fourjs-shell.mts         # Visualization tabs, export picker and backend controls
├── scene3d.mts              # Scene builders, viewport and headless SVG projection
├── scene-export.mts         # glTF, GLB, OpenUSD ASCII and SVG scene exports
├── preview-worker.mts    # `worker_threads` MathML-to-PNG/SVG renderer backed by `@danielsimonjr/sciengjs`
├── model.mts             # `Sheet`, `blank`, `starter` (per-tab state, invalidation, undo/redo)
├── catalog.mts           # Static library (`catalog`), `unitGroups`, `keypadRows`, `validPair`, `insertion`
├── renderer.mts          # Browser renderer entry point (tabs, commands, shortcuts, local preferences)
├── worksheet.mts         # Notebook rows, view switching, settings and result dialogs
├── source-editor.mts     # FourJS editor for the selected cell
├── editor-clipboard.mts  # Native Cut and Copy commands and keyboard paste guidance
├── mathts-language.mts   # Tokenization, completion and hover providers
├── typeset.mts           # Formatted notes and queued, non-evaluating previews
├── navigator.mts         # Cell search, outline, problems and dependency navigation
├── outline.mts           # Read-only index of direct dependencies and diagnostics
├── library.mts           # Scientific library sidebar, collapsible FourJS UI keypad, unit converter
├── controls.mts          # getControl, shared DOM helpers, icons, error cleanup & native dialog
├── index.html            # Trusted HTML shell with strict Content-Security-Policy
├── workbench.css         # Core application layout, worksheet grid, typography, and dialog styles
├── library.css           # Library drawer, keypad, and converter strip styles
├── notebook.css          # Notebook rows and Source editor layout
├── navigator.css         # Navigator lists and dependency links
├── build.mjs             # esbuild + `tsc` build script producing `dist/` bundles, assets, and `.d.ts`
├── run-tests.mjs         # Runs compiled `dist/*.test.mjs` suites under `node --test`
├── smoke.mjs             # Playwright end-to-end Electron smoke suite
├── installed-workbook.mjs  # Installed Workbook API, CLI and session checks
├── installed-workbench.mjs # Installed Workbench document worker check
├── host.test.mts         # Unit tests for `DesktopHost` and `suggestedName`
├── model.test.mts        # Unit tests for `Sheet`, `blank`, `starter`, and run reconciliation
├── library.test.mts      # Unit tests for `catalog`, conversions, keypad rows, and `insertion`
├── preview.test.mts      # Unit tests for `preview` and external workspace bundle resolution
├── mathts-language.test.mts # Editor language provider tests
├── outline.test.mts      # Workbook outline and search tests
├── typeset.test.mts      # Preview queue tests
├── package.json          # Package metadata, scripts, exports, `mathts-workbench` bin, dependencies
├── tsconfig.json         # Strict TypeScript typechecking config for `*.mts`
├── tsconfig.dts.json     # Declaration emit config for the public Node API
├── bunfig.toml           # Keeps package scripts on real Node (`bun = false`)
├── README.md             # Developer and user README (this file)
├── USER_GUIDE.md         # Comprehensive desktop GUI user guide
├── DESIGN.md             # Architecture, layout, and safety design notes
└── LICENSE               # MIT license
```
