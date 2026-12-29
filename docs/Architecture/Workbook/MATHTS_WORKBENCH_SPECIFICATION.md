# MathTS Scientific Workbench Design Specification

## `.mtsw` / `.mdz` Formats, Desktop and Web Hosts & Rendering Architecture

- **Version**: 3.0.0
- **Packages**: `@danielsimonjr/mathts-workbench` (`workbench/`) · `@danielsimonjr/mathts-workbook` (`workbook/`)
- **Author**: Daniel Simon Jr. (@danielsimonjr)
- **Status**: Living Architecture Specification (desktop, browser and headless runtimes)

> **Related Documentation**
>
> - [Workbench README](../../../workbench/README.md) — Quick start, keyboard shortcuts, and verification commands for `@danielsimonjr/mathts-workbench`
> - [Workbench User Guide](../../../workbench/USER_GUIDE.md) — End-user guide for editing, running, previewing, and exporting workbooks
> - [Workbench Design & Implementation Plan](../../../workbench/DESIGN.md) — Layout rationale, security invariants, and release scope
> - [Workbook Runtime README](../../../workbook/README.md) — Headless `mtsw` CLI, `.mtsw` v1.0 schema, `.mdz` editing and transfer, and JSON-RPC `serve` session
> - [Workbook Format Draft](./MATHTS_WORKBOOK_SPECIFICATION.md) — Original December 2025 `.mtsw` format draft

---

## Specification Status Legend

This specification strictly separates **what is shipped in the repository today** from **target / planned architecture**:

| Tag                   | Meaning                                                                                                                                        |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Shipped**           | Implemented and verified in `workbench/` (`@danielsimonjr/mathts-workbench`) or `workbook/` (`@danielsimonjr/mathts-workbook`) on this branch. |
| **Partially Shipped** | Core foundation or subset is shipped; expanded desktop UI wiring or additional capabilities remain planned.                                    |
| **Target / Planned**  | Architectural direction not yet implemented in `workbench/` or `workbook/`. Never treat these sections as shipped behavior.                    |

> **Dependency versions** come from `workbench/package.json`, `workbook/package.json` and the workspace `bun.lock`. Section 9 lists the direct FourJS packages for widgets, scene construction and rendering. Section 7 describes the SciEngJS workers.

---

# Part 1: System Overview, Package Boundaries & File Formats

---

## 1. Executive Summary

The **MathTS Scientific Workbench** (`@danielsimonjr/mathts-workbench`, located at `workbench/`) provides a desktop and browser editor for scientific workbooks. Both hosts use the headless **MathTS Workbook** runtime (`@danielsimonjr/mathts-workbook`, located at `workbook/`).

The architecture combines four pillars:

1. **Portable workbooks** — The workbook runtime and both Workbench hosts default to MathTS MDZ 2.0.0 archives (`.mdz`) for new v1 documents. YAML (`.mtsw`) supports both v1 and v2.
2. **Sandboxed Reactive Computation** — Explicit dependency graphs, deterministic execution ordering, stale-result invalidation, and worker-thread isolation using the MathTS expression engine (**Shipped**).
3. **FourJS editor and scene rendering** — `@danielsimonjr/fourjs-core` dispatches commands. `@danielsimonjr/fourjs-ui` supplies widgets for the library, keypad, visualization pane, export picker and backend controls. The scene and rendering packages power the interactive 3D viewport and scene exports (**Shipped**).
4. **SciEngJS Scientific Rendering Engine (`@danielsimonjr/sciengjs`)** — On desktop, offline scientific rendering via a persistent warm worker pool with SHA-256 LRU caching and zero-copy `ArrayBuffer` transfer (`preview-worker.mts`, `scieng-worker.mts`, `diagram.mts`) covering MathML equations (SVG/PNG), Graphviz `.dot` dependency graphs and diagrams, SMILES/MOL chemistry, and Manifold CAD (**Shipped**).

### Design Philosophy

| Principle                       | Shipped Realization                                                                                                                 | Target Evolution                                                              |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **Human-First & Git-Friendly**  | Plain UTF-8 `.mtsw` YAML, `mtsw strip` for clean diffs and `updateWorkbookCst` for targeted source updates                          | Use CST-preserving updates for ordinary desktop YAML edits                    |
| **Safe by Default**             | Opening never executes cells; sandboxed Electron renderer; MathTS expression sandbox (no `eval`/`vm`); zero-network SciEngJS worker | Signed `.mdz` provenance verification and workspace trust profiles            |
| **Explicit Dependencies**       | Direct-only `depends_on` graph; cycle rejection; transitive stale invalidation                                                      | Optional auto-dependency inference hints alongside authoritative `depends_on` |
| **Decoupled Library Graph**     | Electron, FourJS, and SciEngJS stay strictly inside `@danielsimonjr/mathts-workbench`                                               | Keep `@danielsimonjr/mathts-workbook` headless and dependency-minimal         |
| **Offline & Publication-Ready** | Self-contained HTML, LaTeX/TikZ, PDF, Jupyter, Lean 4 preview and scene export                                                      | Bind the 3D viewport and its exports to workbook data                         |

### Shipped vs. Target Capability Matrix

| Capability                                                                                                                     | `@danielsimonjr/mathts-workbook` (`workbook/`)                                                       | `@danielsimonjr/mathts-workbench` (`workbench/`)                                                                                          | Status      |
| ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| `.mtsw` v1.0 and v2.0 YAML parsing, validation and saving                                                                      | `parseWorkbook`, `validateWorkbookObject`, `Session` and the standalone `updateWorkbookCst` helper   | `DesktopHost.open`, `DesktopHost.save` and `Sheet.upgradeToV2`. Editing a YAML file may normalize its formatting (see Section 3.4).       | **Shipped** |
| Cell types: `code`, `markdown`, `data`, `test`, `equation`, `visualization` + v2.0 `tensor`, `import`, `export`                | Yes (all 6 in v1.0; `tensor`, `import`, `export` unlocked in v2.0 via `CellHandlerRegistry`)         | Yes (editable & executable in worksheet; v2.0 upgrade in Settings)                                                                        | **Shipped** |
| Sandboxed MathTS expression evaluation, compiled AST cache, parallel DAG waves, incremental sessions                           | Yes (`WorkbookExecutor`, `CellHandlerRegistry`, `CompiledExpressionCache`, `runWorkbookWithTimeout`) | Yes (`worker.mts` per-session incremental cache, zero-copy TypedArray transfer, 512 MB cap)                                               | **Shipped** |
| Multi-tab desktop editor, undo/redo, stale invalidation                                                                        | Stateful single-doc `Session` (`mtsw serve`)                                                         | Yes (`Sheet` in `model.mts`, 100-frame history)                                                                                           | **Shipped** |
| FourJS command bus, UI widgets and 3D viewport                                                                                 | Headless runtime                                                                                     | Command events, library, keypad, visualization pane, export picker, backend controls and an interactive sample surface                    | **Shipped** |
| SciEngJS offline rendering (warm worker pool, LRU cache, equations, Graphviz, chemistry, CAD)                                  | Not used (`toHTML` emits native MathML; `mathMLToSVG` wraps MathML)                                  | Yes (`preview.mts`, `scieng-worker.mts`, `diagram.mts` via `@danielsimonjr/sciengjs`)                                                     | **Shipped** |
| Multi-format export (`.html`, `.tex`, `.tex` fragment, `.pdf`, `.ipynb`, `.json`, `.lean`, `.dot`, `.mmd`) & structured import | Yes (`mtsw export`, `toHTML`, `toTeX`, `toIpynb`, `toPDF`, `toDOT`, `toMermaid`, `mtsw import`)      | Yes (`DesktopHost.exportFormat`, `importStructured`, fast in-process HTML/TeX/Jupyter/JSON/DOT/Mermaid + **Export & I/O formats** picker) | **Shipped** |
| `.mdz` workbook archives                                                                                                       | Yes (`readDocument`, `saveDocument`, `packWorkbook`, `extractWorkbook`)                              | Open, edit, save and convert with **Save options**                                                                                        | **Shipped** |
| Canonical 3D & vector scene exports (`.gltf`, `.glb`, `.usda`, `.svg`) & WASM/WebGPU backend controls                          | Backend controls (`configureBackend`, `getBackendDiagnostics`, `MATHTS_BACKEND`)                     | Yes (`scene-export.mts`, `DesktopHost.exportScene`, Settings backend selector & cell timing overlay)                                      | **Shipped** |

---

## 2. System Architecture Overview

### Shipped Desktop Architecture (`workbench/` + `workbook/`)

```mermaid
flowchart TD
  subgraph Renderer["Electron Sandboxed Renderer (workbench/index.html + renderer.js)"]
    UI["HTML/CSS Chrome & Worksheet (renderer.mts, worksheet.mts, controls.mts)"]
    FourBus["Command events (@danielsimonjr/fourjs-core)"]
    FourWidgets["Library, keypad and shell (@danielsimonjr/fourjs-ui)"]
    Model["Per-Tab Document Model (Sheet in model.mts: undo/redo, stale set)"]
    Catalog["Static Scientific Catalog (catalog.mts: Functions, Constants, Units)"]
    Viewport["3D View (scene3d.mts)"]
    UI --> Viewport
    UI --> FourBus
    FourWidgets --> UI
    UI --> Model
    Catalog --> FourWidgets
  end

  subgraph Preload["Context-Isolated Preload Bridge (preload.cjs)"]
    Bridge["window.workbench (documents, calculation, rendering, export, settings)"]
  end

  subgraph Main["Electron Main Process (main.mts + host.mts)"]
    Guard["Sender & Main-Frame URL Trust Guard"]
    Host["DesktopHost (Opaque File Tokens, SHA-256 Change Detection, Unit Conversion)"]
    Guard --> Host
  end

  subgraph Workers["Worker threads and export subprocess"]
    FileWorker["Document worker (document-worker.mts, 512 MiB, one request per window)"]
    CalcWorker["Calculation Worker (worker.mts: worker_threads, 512 MB, 30 s, createExecutor)"]
    PrevWorker["Equation Preview Worker (preview-worker.mts: 384 MB, @danielsimonjr/sciengjs render)"]
    SciWorker["SciEngJS diagram workers (scieng-worker.mts)"]
    ExportProc["Workbook CLI subprocess (PDF and Lean export)"]
  end

  Renderer -->|"IPC invoke/send"| Bridge
  Bridge --> Guard
  Host --> FileWorker
  Host --> CalcWorker
  Host --> PrevWorker
  Host --> SciWorker
  Host --> ExportProc
```

### Browser architecture (`workbench/web/`)

The [browser application](https://danielsimonjr.com/MathTS/Workbench/) uses the same `Workbench` contract, renderer, FourJS editor and worksheet state as the desktop app. [The web entry point](../../../workbench/web/app.mts) binds the interface before importing the renderer. Supported browsers can install the app as a PWA.

- **Files** — The page holds user-selected file handles and snapshots for the current session. The files worker validates YAML, verifies the MDZ profile and generates static reports. A linked save compares the on-disk bytes with the last snapshot. Where the browser provides downloads only, the UI reports that a download was requested.
- **Calculation and preview** — Dedicated [browser workers](../../../workbench/web/RUNTIME.md) isolate calculations, formula previews, Graphviz and conversion from each other. Shared execution code handles dependencies and incremental results. Opening, previewing and exporting remain independent of execution. Every MDZ run requires confirmation.
- **Reports** — PDF uses the browser print dialog with the static HTML report. The Lean exporter emits unchecked proposals from supported equation and test cells. The browser host downloads reports and FourJS scene exports locally.
- **Deployment** — `web/build.mjs` creates a directory of static assets. The reference site serves that directory under `/MathTS/Workbench/`. The service worker checks the integrity of the application assets during installation and scopes its versioned cache to the app. User files and unsaved edits stay outside the cache.

See [installation and file handling](../../../workbench/USER_GUIDE.md#1-getting-started--window-layout) for desktop packages, browser permissions and offline setup.

### Package & Dependency Boundaries

Electron, FourJS, and SciEngJS are deliberately isolated inside `@danielsimonjr/mathts-workbench` (`workbench/package.json`) so library consumers of `@danielsimonjr/mathts-workbook` and core MathTS packages never pull desktop or rendering dependencies into their dependency graph.

| Package                           | Manifest                                           | Key dependencies                                                                                                                                           |
| --------------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@danielsimonjr/mathts-workbench` | [Desktop package](../../../workbench/package.json) | FourJS core, UI, scene and rendering packages, SciEngJS, Lucide, MathTS core, expression, functions and workbook. Electron is optional for Node consumers. |
| `@danielsimonjr/mathts-workbook`  | [Workbook package](../../../workbook/package.json) | MathTS core, expression, functions, plot and YAML. Lean support uses an optional peer.                                                                     |

### Desktop rendering and export (**Shipped**)

- `library.mts` and `fourjs-shell.mts` mount FourJS widgets. `worksheet.mts` presents the notebook and `source-editor.mts` hosts the FourJS editor. Both use the same workbook, history, execution and trust checks.
- `diagram.mts` renders the workbook dependency graph through a SciEngJS worker. `scene3d.mts` builds and displays a separate interactive scene.
- `export-io.mts` handles structured import and workbook exports. `scene-export.mts` encodes a scene as SVG, glTF, GLB or OpenUSD ASCII. Choosing the workbook format (`.mtsw` or `.mdz`) remains a separate **Save options** action.

---

## 3. Document & Distribution Format Specifications (`.mtsw` & `.mdz`)

### 3.1 Shipped `.mtsw` v1.0 Format Specification (**Shipped**)

The shipped workbook parser (`workbook/src/document/parser.ts`) and desktop host (`workbench/host.mts`) operate on **`.mtsw` version `1.0`** UTF-8 YAML documents.

#### Document Structure

```yaml
version: '1.0'
metadata:
  title: 'Deriving the Speed of Light in a Vacuum'
  author: 'MathTS Workbook'
  description: 'A live, self-verifying derivation of c.'
  tags:
    - physics
    - electromagnetism
  created: '2026-01-15T12:00:00Z'
  modified: '2026-01-15T14:30:00Z'
runtime:
  engine: mathts # mathts | custom
  execution: reactive # reactive | sequential | manual
  timeout: 30000 # optional timeout hint (ms)
cells:
  - markdown: |
      # Introduction
      The Maxwell relation gives $c = 1 / \sqrt{\varepsilon_0 \mu_0}$.
    id: intro

  - equation: c = 1 / sqrt(epsilon_0 * mu_0)
    id: maxwellEq

  - code: '8.8541878128e-12'
    id: eps0

  - code: '1.25663706212e-6'
    id: mu0

  - code: 1 / sqrt(eps0 * mu0)
    id: cMaxwell
    depends_on: [eps0, mu0]
    output: 299792458.0000065

  - data: '[4.0e-7, 5.0e-7, 6.0e-7, 7.0e-7]'
    id: lambdas

  - code: cMaxwell ./ lambdas
    id: nus
    depends_on: [cMaxwell, lambdas]

  - visualization: |
      type: line
      title: "Vacuum: frequency vs wavelength"
      x: { label: "wavelength λ (m)", data: lambdas }
      y: { label: "frequency ν (Hz)", data: nus }
    id: dispersionChart
    depends_on: [lambdas, nus]

  - test: abs(cMaxwell - 299792458) / 299792458 < 1e-6
    id: checkMaxwell
    depends_on: [cMaxwell]
    output: true
```

#### Canonical Rules (Enforced by `parseWorkbook` & `DesktopHost`)

1. **Version and encoding** — Workbench accepts regular files with up to **4 MiB** of UTF-8 source. Missing `version` defaults to `'1.0'`. Use the quoted string `'1.0'` for compatibility with both formats. YAML also accepts version `'2.0'` (Section 3.3).
2. **YAML Hardening**: Parsed with YAML core schema, prototype-pollution key checks (`__proto__`, `constructor`, `prototype`), and duplicate-key / alias rejection in strict MDZ ingestion.
3. **Cell Identity**: Every cell requires an `id` matching `^[A-Za-z_][A-Za-z0-9_]*$`. Duplicate IDs are rejected.
4. **Exactly One Type Key**: Each cell mapping must contain **exactly one** recognized type key (`code`, `markdown`, `data`, `test`, `equation`, `visualization`, or the reserved keys `tensor`, `export`), whose value is coerced to string content. Extra non-reserved keys (such as `leanWitness`) are preserved in `cell.metadata`.
5. **Explicit Direct-Only Dependencies**: `depends_on` lists upstream cell IDs. A dependency's evaluated result is bound into the cell's MathTS expression scope under its cell `id`. Scope is **direct-only (non-transitive)**: a cell only sees IDs listed in its own `depends_on`. Missing dependency IDs and dependency cycles are rejected.
6. **Stored Outputs**: Cached `output` and `error` fields live inline on each cell object. Opening a `.mtsw` file in Workbench displays stored outputs without executing any cells.

#### Shipped vs. Reserved Cell Types

| Type Key        | Status               | Runtime & Workbench Behavior                                                                                                                                                                                                                                      |
| --------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `code`          | **Shipped**          | Evaluated via `@danielsimonjr/mathts-functions` `evaluate()`; last expression value is the output. Supports SciEngJS equation preview in Workbench.                                                                                                               |
| `markdown`      | **Shipped**          | Documentation prose; passed through verbatim without evaluation. Rendered to HTML/LaTeX/Jupyter on export.                                                                                                                                                        |
| `data`          | **Shipped**          | Structured YAML payload parsed with hardened `parseYamlSafe()` into a value usable by dependent cells.                                                                                                                                                            |
| `test`          | **Shipped**          | Boolean assertion evaluated via MathTS expression engine (`true` → `pass`, `false` → `fail`, non-boolean → `error`). Supports SciEngJS equation preview.                                                                                                          |
| `equation`      | **Shipped**          | Display-only MathTS expression syntax (not raw LaTeX; never evaluated). Rendered via SciEngJS PNG preview in Workbench, MathML in HTML export, and `.toTex()` in LaTeX export.                                                                                    |
| `visualization` | **Shipped**          | Display-only YAML chart specification (`type: line \| scatter \| bar`, `x: { label, data }`, `y: { label, data }`, optional `title`) validated by `validateChartSpecs()` and rendered via `@danielsimonjr/mathts-plot` to SVG (HTML/Jupyter) or TikZ (LaTeX/PDF). |
| `tensor`        | **Reserved in v1.0** | Use v2.0 for Einstein-notation tensor algebra.                                                                                                                                                                                                                    |
| `import`        | **Reserved in v1.0** | Use v2.0 for declarative import descriptors.                                                                                                                                                                                                                      |
| `export`        | **Reserved in v1.0** | Use v2.0 for declarative export descriptors.                                                                                                                                                                                                                      |

---

### 3.2 MDZ 2.0.0 — MathTS Workbook v1 Profile (**Shipped**)

`@danielsimonjr/mathts-workbook` implements lossless, self-verifying workbook distribution using **MDZ 2.0.0** (`workbook/src/document/mdz.ts`, `workbook/src/document/mdz-zip.ts`).

- **Profile URI**: `https://mdz-format.org/profiles/mathts-workbook/v1`
- **File API** — `readDocument(path)` returns a verified snapshot. Pass it to `saveDocument(path, workbook, original)` for edits or conversion. `packWorkbook` and `extractWorkbook` operate on bytes.
- **CLI Commands**: `mtsw pack <file.mtsw> -o <out.mdz>`, `mtsw extract <file.mdz> -o <out.mtsw>`, and `mtsw export <file.mtsw> --format mdz -o <out.mdz>` (all support `--json` with `data.path`, `data.bytes`, and `data.sourceSha256`)

#### Static review and execution

`mtsw new study` creates `study.mdz`. Use `mtsw new study.mtsw` to select YAML or set `MATHTS_WORKBOOK_DEFAULT_FORMAT=mtsw` before startup to restore YAML creation. `mtsw describe study.mdz --preview` shows the verified static source preview. `mtsw describe study.mdz --json` exposes the whole-file `sha256` and the separate `sourceSha256`. Use the whole-file hash with `run --expect-hash` to check that a reviewed file is unchanged.

Opening, editing and saving an archive never runs cells. Review all source before using `mtsw run study.mdz --trust` or `mtsw prove study.mdz --trust`. MDZ document exports default to static rendering. To execute during a rendered export or produce a JSON run report, supply `--run --trust`. Lean source and MDZ distribution exports stay static.

The desktop asks for **Run once** on each MDZ calculation. **Save** keeps the current format. **Save options** converts to YAML or MDZ at a fresh path. Reopened MDZ tests show **Not run**, and static MDZ reports flag potentially stale values and keep test badges neutral.

#### Normative Archive Layout

An MDZ MathTS Workbook v1 archive is a single-disk ZIP 2.0 archive containing **exactly three ordered regular-file members** (no extra fields, comments, directories, symlinks, or trailing bytes):

| Order | Member Path                 | Max Size | Purpose                                                                                                                                                                                                                                                                                          |
| ----- | --------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1     | `manifest.json`             | 64 KiB   | Closed-schema MDZ 2.0.0 manifest binding profile URI, UUID, ISO-8601 timestamps, SHA-256 digests (`content_id` and `content_hash`), and strict `security.permissions` (`allow_scripts`, `allow_kernels`, `allow_external_links`, `allow_external_images`, `allow_external_includes` all `false`) |
| 2     | `document.md`               | 16 MiB   | Deterministic `source-v1` CommonMark preview listing all cells (`::cell{language="mathts" id="cell-<id>" frozen="true"}` for `code`/`test` cells; fenced `yaml`/`text` blocks for other types). Omits cached outputs so generic MDZ readers display static source safely.                        |
| 3     | `assets/data/workbook.mtsw` | 8 MiB    | **Authoritative byte-exact original UTF-8 YAML**, preserving comments, UTF-8 BOM, line endings, metadata, errors, and cached outputs.                                                                                                                                                            |

- **Total Archive Limit**: 32 MiB (`MAX_ARCHIVE_BYTES`).
- **Verification on `extractWorkbook()`**: Checks ZIP envelope and local/central headers, rejects duplicate JSON/YAML keys and YAML aliases, verifies the closed manifest shape and both SHA-256 digests, validates `.mtsw` v1.0 semantics (acyclic dependency graph, valid chart specs), and regenerates `document.md` to confirm byte-for-byte agreement with the archived preview before returning the original YAML bytes.
- Packing and extraction stay offline and never execute cells. New packages carry a fresh document ID and timestamps. The preview is deterministic for a given source. Integrity checks detect mismatches but cannot authenticate an author. The current profile rejects signatures and unknown members.
- Extraction recovers the exact stored YAML, including comments, metadata and caches. Use `mtsw pack input.mtsw --redact -o public.mdz` for a reduced copy. Review cell content, including embedded data and code comments, before sharing either form.

---

### 3.3 `.mtsw` v2.0 Format Extensions (**Shipped**)

`Sheet.isV2` reports the active schema. In a v1.0 YAML tab, **Settings** offers the undoable `Sheet.upgradeToV2()` operation. MDZ archives use the workbook v1 profile. To upgrade an MDZ workbook, choose **Save as YAML (.mtsw)…** first and upgrade the v1.0 YAML copy. Workbench hides the upgrade action for archives and rejects saving a v2.0 workbook as MDZ.

`.mtsw` version `'2.0'` extends the format without breaking v1.0 workbooks (`version: '1.0'` retains strict reserved-type checks for full backward compatibility):

- **`tensor` cells**: Deterministic Einstein summation contraction (`C_{ik} := A_{ij} * B_{jk}`, traces, outer products, upper/lower and Unicode Greek indices, plus structured `coordinates`/`metric`/`components`/`expression` YAML specs) executed via `tensorCellHandler` in `workbook/src/execution/cell-registry.ts`.
- **`import` and `export` cells**: Safe local declarative import descriptors (rejecting URI schemes, absolute paths, and `..` traversal) and declarative export artifact descriptors (`format`, `target`, `sourceCell`) without performing untrusted disk I/O during evaluation.
- **Rich `visualization` specifications**: Declarative FourJS 2D/3D scenes (`renderer: fourjs`, supporting `surface`, `parametric`, `curve3d`, `vectorField`, `tensorGlyph`, `spacetime`, `custom`) and SciEngJS diagrams (`renderer: sciengjs`, supporting `dot`, `smiles`, `mol`, `mathml`, `cad`) validated in `workbook/src/document/charts.ts` alongside classic `line`/`scatter`/`bar` charts. The workbook validator accepts `sceneType: custom`. The Workbench scene builder implements the six named kinds in Section 9.2.
- **Richer Document Header & Metadata**: Optional `metadata.bibliography` (`BibliographyEntry[]` for BibTeX/CSL), `runtime.backend` (`js | wasm | webgpu`), `runtime.parallel`, `runtime.coordinates`, and per-cell `display` metadata.
- **CST-Preserving Serialization**: `updateWorkbookCst(originalYaml, next)` (`workbook/src/document/cst-update.ts`) patches YAML via `yaml`'s `parseDocument()` AST/CST to preserve comments, key order, CRLF/LF endings, BOM, and unedited numeric tokens.

---

### 3.4 Git Integration & Diff Hygiene (**Shipped**)

Because `.mtsw` files store cached outputs inline on cells, `mtsw strip` produces clean, output-free YAML for version control:

```bash
# Print stripped workbook to stdout
mtsw strip document.mtsw > document-clean.mtsw

# Rewrite in place (atomic write)
mtsw strip document.mtsw -w
```

Workbench preserves the original bytes on an unchanged save. Editing an existing YAML file may normalize its formatting or drop comments and fields outside the public model. The host asks for confirmation before rewriting a noncanonical YAML original. For MDZ edits the writer patches the source tree, retains the document ID and regenerates the preview and digests. It rejects edits that would silently lose unmodeled data.

---

## 4. MIME Types, File Associations & Package Layout

### File Types & MIME Registration

| Extension | MIME Type                                                                                  | Status                              | Role                                                               |
| --------- | ------------------------------------------------------------------------------------------ | ----------------------------------- | ------------------------------------------------------------------ |
| `.mtsw`   | `application/vnd.mathts.workbook+yaml` (proposed; `application/yaml` inside MDZ manifests) | **Shipped**                         | Primary UTF-8 YAML workbook format                                 |
| `.mdz`    | `application/vnd.mdz+zip` (ZIP 2.0 container, MDZ 2.0.0 profile `mathts-workbook/v1`)      | **Shipped**                         | Lossless offline distribution package with static Markdown preview |
| `.html`   | `text/html`                                                                                | **Shipped**                         | Self-contained offline HTML5 report (native MathML + inline SVG)   |
| `.tex`    | `application/x-latex`                                                                      | **Shipped** (`workbook/`)           | Standalone LaTeX or `\input` fragment with vector TikZ charts      |
| `.pdf`    | `application/pdf`                                                                          | **Shipped** (`workbook/`)           | Compiled PDF via `toTeX()` → `latexToPdf()`                        |
| `.ipynb`  | `application/x-ipynb+json`                                                                 | **Shipped** (`workbook/`)           | Jupyter notebook (nbformat v4)                                     |
| `.lean`   | `text/plain`                                                                               | **Shipped (Preview)** (`workbook/`) | Unchecked Lean 4 identity theorems (`@danielsimonjr/mathts-lean`)  |

### Workspace & Build Layout (`workbench/`)

The workbench package lives at **`workbench/`** (replacing legacy pre-workspace paths such as `tools/workbench`) and builds via `workbench/build.mjs` (`esbuild` + `tsc -p tsconfig.dts.json`):

| Source File                                  | Build Output                                          | Runtime Environment      | Responsibility                                                                                                 |
| -------------------------------------------- | ----------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `workbench/index.mts`                        | `dist/index.js`, `dist/index.d.ts`                    | Node.js (ESM)            | Pure-Node programmatic API (no Electron required at import time)                                               |
| `workbench/cli.mts`                          | `dist/cli.js` (`mathts-workbench` bin)                | Node.js (ESM)            | Resolves `electron` binary and spawns `dist/main.mjs`                                                          |
| `workbench/main.mts`                         | `dist/main.mjs`                                       | Electron Main            | Window creation, security lockdown, native dialogs, IPC routing                                                |
| `workbench/preload.mts`                      | `dist/preload.cjs`                                    | Electron Preload (CJS)   | Context-isolated `window.workbench` bridge                                                                     |
| `workbench/host.mts`                         | Bundled into `index.js` & `main.mjs`                  | Node / Electron Main     | `DesktopHost`: file handles, validation, worker lifecycle, HTML export, unit conversion                        |
| `workbench/documents.mts`                    | Bundled into host and document worker                 | Node / Electron Main     | `DocumentWorker`, request types and shared snapshot validation                                                 |
| `workbench/document-worker.mts`              | `dist/document-worker.mjs`                            | Node `worker_threads`    | Read and validate documents, prepare snapshots and write YAML or MDZ files                                     |
| `workbench/worker.mts`                       | `dist/worker.mjs`                                     | Node `worker_threads`    | Isolated workbook execution via `createExecutor().runReport()`                                                 |
| `workbench/preview.mts`                      | Bundled into `index.js` & `main.mjs`                  | Node / Electron Main     | Persistent equation preview worker coordinator, cache and cancellation                                         |
| `workbench/preview-worker.mts`               | `dist/preview-worker.mjs`                             | Node `worker_threads`    | Offline MathTS → MathML → `@danielsimonjr/sciengjs` PNG or SVG renderer                                        |
| `workbench/scieng-worker.mts`                | `dist/scieng-worker.mjs`                              | Node `worker_threads`    | Offline SciEngJS rendering for the diagram pool                                                                |
| `workbench/diagram.mts`                      | Bundled into `index.js` and `main.mjs`                | Node / Electron Main     | Diagram rendering, dependency graphs and worker pool management                                                |
| `workbench/export-io.mts`                    | Bundled into `index.js` and `main.mjs`                | Node / Electron Main     | Structured imports and workbook export                                                                         |
| `workbench/scene-export.mts`                 | Bundled into `index.js` and `main.mjs`                | Node / Electron Main     | SVG, glTF, GLB and OpenUSD ASCII export                                                                        |
| `workbench/scene3d.mts`                      | Bundled into `index.js`, `main.mjs` and `renderer.js` | Node and Browser         | Scientific scene builders, SVG projection and browser viewport                                                 |
| `workbench/fourjs-shell.mts`                 | Bundled into `renderer.js`                            | Browser                  | Visualization tabs, export picker and backend controls                                                         |
| `workbench/renderer.mts`                     | `dist/renderer.js`                                    | Browser (Chrome 130 ESM) | Top-level desktop UI controller, FourJS `EventEmitter` command bus, keyboard shortcuts                         |
| `workbench/worksheet.mts`                    | Bundled into `renderer.js`                            | Browser                  | `WorksheetView` manages the active worksheet DOM, highlighting, cell settings and previews                     |
| `workbench/library.mts`                      | Bundled into `renderer.js`                            | Browser                  | FourJS-UI (`mountUI`) library category tabs, searchable catalog, scientific keypad, unit converter             |
| `workbench/controls.mts`                     | Bundled into `renderer.js`                            | Browser                  | `getControl`, text-only DOM builders, Lucide icons and native `<dialog>` helper                                |
| `workbench/catalog.mts`                      | Bundled into `index.js` & `renderer.js`               | Node & Browser           | Static catalog (Functions, Constants, Units), keypad layout, `insertion()`, `validPair()`, `conversionValue()` |
| `workbench/model.mts`                        | Bundled into `index.js` & `renderer.js`               | Node & Browser           | Immutable per-tab `Sheet` model, undo/redo, invalidation, `blank()`, `starter()`                               |
| `workbench/contract.mts`                     | Declarations (`dist/contract.d.ts`)                   | Shared Types             | `Workbench`, `OpenFile`, `SaveFile`, `Run`, `Result`                                                           |
| `index.html`, `workbench.css`, `library.css` | Copied to `dist/`                                     | Browser                  | Trusted HTML shell with strict CSP and application stylesheets                                                 |

---

# Part 2: Computation Runtime, Document Model & Host Bridge

---

## 5. Computation Layer & Reactive Execution

### 5.1 Shipped Workbook Runtime (`@danielsimonjr/mathts-workbook`) (**Shipped**)

The computation engine lives in `workbook/src/` and has zero UI dependencies:

- **Parser & Serializer** (`workbook/src/document/parser.ts`, `yaml-safe.ts`, `charts.ts`): Hardened YAML parsing, identifier and cell-type validation, prototype-pollution guard, chart spec validation, and `stripOutputs()`.
- **Dependency Graph** (`workbook/src/document/graph.ts`): `buildDependencyGraph()`, `topologicalSort()`, `detectCycles()`, `getDependents()`, `getAncestors()`, `toMermaid()`, and `toDOT()`.
- **Executor** (`workbook/src/execution/executor.ts`): `WorkbookExecutor` / `createExecutor(workbook)` evaluates cells in dependency order (`graph.executionOrder`):
  - `code` and `test` cells execute through `@danielsimonjr/mathts-functions` `evaluate()` with a direct-only scope map containing only outputs of IDs listed in `dependsOn`. No `eval`, `Function`, or `node:vm` is used.
  - `data` cells parse structured YAML via `parseYamlSafe()`.
  - `markdown`, `equation`, and `visualization` cells are display-only (not evaluated).
  - `runReport({ only? })` executes continue-on-error (returning `{ ok, cells: CellResult[] }`, or a synthetic `'(workbook)'` error on graph/cycle failure) and supports single-cell plus transitive-ancestor runs via `only`.
  - `runAll()` emits `WorkbookEvent` streams (`cell:start`, `cell:success`, `cell:error`, `cell:stale`, `workbook:complete`) and throws on the first cell error.
- **Hard-Timeout Worker** (`workbook/src/timeout-runner.ts`): `runWorkbookWithTimeout(source, { timeoutMs })` executes an entire workbook in a `worker_threads` Worker and forcibly terminates it with `WorkbookTimeoutError` if the budget expires.
- **Persistent sessions** — `mtsw serve` accepts newline-delimited JSON-RPC 2.0 requests over stdio. `open` and `describe` report `format`, `sha256` and `dirty`. Edits such as `cell/edit` invalidate the affected results. `run` computes stale cells in the requested scope and returns `cell/event` notifications. Every MDZ run requires `params.trust` set to `true`, equivalent to `session.run(only, { trust: true })`.
- **Machine contract** — Commands supporting `--json` use the envelope `{ schemaVersion: { major: 1, minor: 1 }, command, ok, data, problems }`. Clients can ignore additional fields when the major version matches.

---

### 5.2 Shipped Workbench Document Model (`workbench/model.mts`) (**Shipped**)

Each open tab in `@danielsimonjr/mathts-workbench` is managed by an instance of `Sheet`, which cleanly separates workbook source from presentation state:

- **Immutable Undo/Redo Stack**: Maintains up to 100 past `Frame` snapshots (`{ workbook, selected, stale, results }`) and a redo stack. Continuous typing in the same cell coalesces into a single undo frame until `endEdit()` (on blur, snapshot, or structural change).
- **Transitive Invalidation**: Editing cell content or configuration computes transitive `dependents(cells, [id])`, marks affected cells stale, and strips cached `output`/`error` from affected cells so stale values are never misread as current.
- **Dependency Safety**: `configure()` validates identifier syntax (`^[A-Za-z_][A-Za-z_0-9]*$`), rejects duplicate IDs, rejects missing dependencies, rejects cycles, and blocks renaming or deleting a cell while another cell lists it in `dependsOn`.
- **In-Flight Run Reconciliation**: `start(requestId, only)` captures a `structuredClone` snapshot and sets `#acceptReply = true`. Any edit, undo, redo, or cancellation clears `#acceptReply` so delayed replies from superseded runs are safely discarded by `finish()`. On accepted partial reruns, any downstream dependents whose upstream output changed are automatically marked stale.
- **Cancellation** — `Sheet.stop(requestId)` returns `false` for a stopped or superseded request. This prevents a delayed error from overwriting a newer status. To stop the active calculation the renderer clears the sheet’s pending run and calls `DesktopHost.cancel(id)`. Declining an MDZ run reports `Run cancelled`.
- **Zero-Execution Starter**: `starter()` returns a 6-cell workbook (`n`, `sum`, `root`, `angle`, `storage`, `check`) with pre-populated `output` values so initial launch never triggers evaluation.

---

### 5.3 Shipped Electron Host, Security & IPC Contract (**Shipped**)

`@danielsimonjr/mathts-workbench` enforces strict privilege separation between the untrusted UI renderer and local OS capabilities:

1. **Sandboxed `BrowserWindow`** (`workbench/main.mts`):
   - `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`.
   - Denies popups (`setWindowOpenHandler`), blocks navigations and webview attachments (`will-navigate`, `will-frame-navigate`, `will-attach-webview`), and restricts permissions exclusively to `clipboard-sanitized-write` for the window's own `index.html` URL.
   - Content Security Policy (`workbench/index.html`):
     ```text
     default-src 'none'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'
     ```
2. **Minimal Context Bridge** (`workbench/preload.mts`, `workbench/contract.mts`):
   - Exposes the typed `window.workbench` methods listed in Section 12.1 for documents, calculation, rendering, exports and settings. No raw `ipcRenderer`, `fs`, `child_process`, or file paths enter the renderer.
   - Every IPC handler verifies `trusted(event)` (matching `event.sender`, `event.senderFrame === mainFrame`, and exact local page URL) and sanitizes OS errors containing filesystem paths.
3. **Opaque Document Tokens & Disk Conflict Checks** (`workbench/host.mts`):
   - Each token identifies a host-side `Snapshot` with the format, original bytes and whole-file SHA-256 digest. Only the token, name and workbook pass to the renderer on open. Windows path comparisons ignore case. Opening the same path twice creates separate tokens.
   - `DesktopHost.save()` rechecks token ownership after dialogs. For an in-place save, `saveDocument` compares the current disk digest with the original before replacing the file. A change in another tab or application can invalidate the snapshot. A duplicate tab alone does not block an in-place save. The other-tab target check applies only when choosing a new destination.
   - Save As requires an unused destination and returns a new token. The original remains on disk. Pass the active token to `run` and `exportHtml` to retain the archive consent and static-report rules.
4. **Document worker** (`workbench/documents.mts` and `workbench/document-worker.mts`)
   - Each window can run one file worker request at a time. The host rejects overlapping requests. A save uses separate preparation and write requests, so a native dialog does not occupy the worker. The renderer suppresses repeated saves of the same tab and keeps later edits marked as unsaved.
   - The worker reads and verifies files, validates serialized snapshots, checks whether an in-place YAML edit would normalize the source and calls `saveDocument` for approved writes. Calculations and equation previews use independent workers.
   - The worker has a 512 MiB V8 old-generation limit. Open and preparation each time out after 30 seconds. Closing the host cancels these requests. A write in progress has no timeout and can finish cleanup on close. The host checks the token again after the write so a released token stays invalid.
5. **Isolated Calculation Worker** (`workbench/worker.mts` + `DesktopHost.run()`):
   - Runs in Node `worker_threads` with `maxOldGenerationSizeMb: 512`, a default 30-second timeout, a maximum of 2 concurrent runs per window, and a 4 MiB serialized response cap.
   - Reuses an idle worker thread for loaded modules, but instantiates a fresh `createExecutor(workbook)` per run so evaluation scopes never leak across tabs or runs.
   - `result.output` contains formatted text. `result.value` preserves numbers (including infinities and `NaN`), strings, Booleans, `null`, arrays and plain objects. When a worker returns a `Float64Array`, `Float32Array` or `Uint8Array` as a cell result, `Sheet.finish` converts the vector to a plain array for storage as a YAML sequence. The worker copies repeated references independently to avoid YAML aliases. Cyclic values and class instances use the formatted text.

---

### 5.4 Computation Layer Extensions (**Shipped**)

- **Extensible Cell Handler Registry (`ICellHandler` / `CellHandlerRegistry`)**: Implemented in `workbook/src/execution/cell-registry.ts` with built-in handlers for all v1.0 and v2.0 cell types (`code`, `test`, `data`, `markdown`, `equation`, `visualization`, `tensor`, `import`, `export`) and a bounded `CompiledExpressionCache` LRU cache over `compile(source)`.
- **Direct Structural Validation & Incremental Worker Execution**: `DesktopHost.run()` validates in-memory workbooks directly via `validatedWorkbook()` (`validateWorkbookObject()`, eliminating the ~5.5 ms YAML serialize/re-parse round-trip), and `workbench/worker.mts` maintains bounded per-session incremental caches (`sessionKey`) plus zero-copy `ArrayBuffer` transfers for `Float64Array`/`Float32Array`/`Uint8Array` results.
- **Parallel Independent Cell Scheduling**: `WorkbookExecutor.runReport({ parallel: true, signal })` groups ready cells into topological DAG waves executed via `Promise.all` with deterministic output ordering, per-cell `durationMs` timing, and `AbortSignal` cancellation.
- **Tensor Einstein-Notation Evaluator**: `tensorCellHandler` parses and evaluates Einstein-summation contractions and coordinate/metric tensor specs deterministically over direct `dependsOn` scope values.

---

# Part 3: Visualization & Scientific Rendering Engines (SciEngJS & FourJS)

---

## 6. Scientific Rendering Architecture

MathTS divides rendering cleanly across four specialized layers, replacing the legacy single-process draft (which assumed direct `mathjax-full`, `katex`, `@hpcc-js/wasm`, `D3.js`, `Three.js`, and `Puppeteer` dependencies):

| Layer                            | Package                                        | Shipped Role                                                                                      | Target / Planned Role                                                      |
| -------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| **Scientific Rendering Engine**  | `@danielsimonjr/sciengjs` (`1.4.0`)            | Offline PNG and SVG previews, dependency graphs, chemistry and CAD rendering APIs                 | Inline scientific diagrams in worksheet cells                              |
| **Desktop UI and scenes**        | Direct FourJS dependencies in Section 9.1      | Command events, retained widgets, interactive 3D viewport and scene export                        | Resolve scene data from selected visualization cells                       |
| **Headless Plot Engine**         | `@danielsimonjr/mathts-plot` (`^0.6.2`)        | Zero-dependency SVG & TikZ 2D charts (`line`, `scatter`, `bar`) and `latexToPdf()` in `workbook/` | Additional 2D plot types (histograms, heatmaps, contour plots, error bars) |
| **Native Expression Formatting** | `@danielsimonjr/mathts-expression` (`^0.16.1`) | `.toMathML()`, `.toTex()`, `mathMLDocument()` for HTML/TeX exports and SciEngJS preview input     | Expanded symbolic notation (tensors, piecewise, integrals, matrices)       |

---

## 7. SciEngJS Integration (`@danielsimonjr/sciengjs`)

### 7.1 Shipped Offline Equation Preview Pipeline (**Shipped**)

In `@danielsimonjr/mathts-workbench`, `@danielsimonjr/sciengjs` (`1.4.0`) provides offline, zero-network scientific equation rendering in `workbench/preview.mts` and `workbench/preview-worker.mts`.

```mermaid
sequenceDiagram
  participant User as Renderer (worksheet.mts)
  participant Host as DesktopHost (host.mts)
  participant Coord as preview.mts
  participant Worker as preview-worker.mts
  participant SciEng as @danielsimonjr/sciengjs

  User->>Host: window.workbench.preview(source)
  Host->>Coord: preview(source, abortController.signal)
  Note over Coord: Validate non-empty, <= 2,048 chars, enforce single in-flight slot
  Coord->>Worker: Acquire worker on cache miss (heap <= 384 MB, 30 s timeout)
  Worker->>Worker: parse(source) -> mathMLDocument(ast)
  Note over Worker: Never evaluates expression; rejects raw HTML/SVG/MathML input
  Worker->>SciEng: render({ type: 'mathml', source: mathml, format: 'png', options: { scale: 2 } }, limits)
  SciEng-->>Worker: { bytes, mime }
  Note over Worker: Verify mime === 'image/png', PNG signature, <= 1 MiB, <= 4,000,000 px
  Worker-->>Coord: Uint8Array PNG bytes
  Coord-->>Host: data:image/png;base64,...
  Host-->>User: Data URL rendered in native image with source alt text
```

#### PNG preview example and security bounds (`workbench/preview-worker.mts`)

```ts
import { render } from '@danielsimonjr/sciengjs';
import { mathMLDocument } from '@danielsimonjr/mathts-expression';
import { parse } from '@danielsimonjr/mathts-functions';

const mathml = mathMLDocument(parse(request.source));
const { bytes, mime } = await render(
  { type: 'mathml', source: mathml, format: 'png', options: { scale: 2 } },
  {
    allowNetwork: 'none',
    maxMathChars: 32_768,
    maxSourceBytes: 65_536,
    maxMemoryMb: 192,
    timeoutMs: 12_000,
  }
);
```

Key invariants verified by `workbench/preview.test.mts` and `workbench/smoke.mjs`:

- **No Evaluation, No Raw Markup**: Input must parse as a valid MathTS expression (up to 2,048 characters). Arbitrary HTML/SVG payloads fail parsing before SciEngJS is invoked; undefined identifiers and functions preview cleanly from the AST alone.
- **Strict Resource & Output Validation**:
  - `allowNetwork: 'none'` prevents external font or asset fetches.
  - Worker heap capped at 384 MiB (`maxOldGenerationSizeMb: 384`), SciEngJS internal limit `192` MiB / `12,000` ms, outer worker watchdog `30,000` ms.
  - Output checked for `mime === 'image/png'`, exact 8-byte PNG signature (`89504e470d0a1a0a`), byte length `<= 1 MiB`, and decoded IHDR pixel area (`width * height <= 4,000,000`).
- **Preview lifetime** — Closing the preview dialog discards late results. The single preview slot remains occupied until the worker finishes or times out. A caller can cancel through `AbortSignal`, and closing the window calls `DesktopHost.dispose()` to abort an active preview.
- **Accessible Presentation**: Rendered as a native `<img class="equation">` with the original MathTS expression as `alt` text; a failed preview leaves the cell source untouched.

---

### 7.2 Bundled SciEngJS Capabilities & Integrated Worker Pool (**Shipped**)

Inspecting `bun.lock` for `@danielsimonjr/sciengjs@1.4.0` shows the following bundled scientific engines already present in the workbench dependency tree:

| Bundled Engine in `@danielsimonjr/sciengjs@1.4.0` | Version            | Workbench role and planned extensions                                                                                                                                         |
| ------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@mathjax/src` + `@mathjax/mathjax-newcm-font`    | `4.1.3`            | Offline MathML/LaTeX equation typesetting (currently backs `render({ type: 'mathml', format: 'png' })`; planned for inline SVG/PNG cell output rendering and equation blocks) |
| `@resvg/resvg-wasm`                               | `2.6.2`            | Offline WASM SVG-to-PNG rasterization (currently backs scale-2 PNG previews; planned for figure snapshot export)                                                              |
| `@viz-js/viz`                                     | `3.32.0`           | Offline Graphviz layout & SVG/PNG rendering for `.dot` diagram cells and interactive workbook dependency graph visualization                                                  |
| `manifold-3d` & `occt-import-js`                  | `4.0.0` / `0.0.23` | CAD rendering. Feeding imported CAD geometry into the desktop 3D viewport remains planned.                                                                                    |
| `openchemlib`                                     | `9.26.0`           | 2D chemical structure / molecular rendering for chemistry & materials science cells                                                                                           |
| `parse5`                                          | `8.1.1`            | Safe HTML/MathML fragment parsing inside SciEngJS                                                                                                                             |

**Shipped SciEngJS Enhancements (`workbench/preview.mts`, `workbench/scieng-worker.mts`, `workbench/diagram.mts`)**:

- **Warm Persistent Workers & SHA-256 LRU Caching**: Both `preview()` and `SciEngRenderPool` keep a warm idle worker (`unref()`'d so processes exit cleanly) with zero-copy `ArrayBuffer` transfers and a 128-entry SHA-256 cache, cutting warm repeated equation previews from **2,618.6 ms → 0.01 ms** and warm distinct previews from **2,521.6 ms → 714.1 ms** (3.5× faster).
- **Inline Equation, Graphviz, Chemistry & CAD Renderers**: `renderInlineEquation()`, `renderDependencyGraph()`, and `renderSciEngDiagram()` dispatch MathML (`svg`/`png`), Graphviz DOT (`@viz-js/viz`), chemistry (`smiles`/`mol`/`sdf` via `openchemlib`), and CAD (`cad`/`stl`/`step`/`brep`/`obj`/`ply` via `manifold-3d`) through `scieng-worker.mts` under strict `allowNetwork: 'none'`, SVG sanitization (`sanitizeSvg`), and PNG header/pixel-area validation (`validatePng`).

---

## 8. 2D Plotting & Diagram Rendering

### 8.1 Shipped 2D Charts (`@danielsimonjr/mathts-plot`) (**Shipped**)

In `workbook/src/render/svg.ts` and `workbook/src/document/charts.ts`, `visualization` cells use a declarative YAML chart specification validated before export and MDZ packing:

```yaml
- visualization: |
    type: line # line | scatter | bar (default: line)
    title: "Vacuum: frequency vs wavelength (ν = c/λ)"
    x: { label: "wavelength λ (m)", data: lambdas }
    y: { label: "frequency ν (Hz)", data: nus }
  id: dispersionChart
  depends_on: [lambdas, nus]
```

- `renderChart(spec, xRaw, yRaw, format)` coerces MathTS `Unit` (`.toNumeric()`), `Matrix` (`.toArray()`), `bigint`, and numeric arrays to plain numbers and delegates to `@danielsimonjr/mathts-plot` (`line`, `scatter`, `bar`).
- Emits inline **SVG** for `.html` and `.ipynb` exports and embeddable vector **TikZ** for `.tex` and `.pdf` exports, with title and axis labels safely escaped by `@danielsimonjr/mathts-plot`.

### 8.2 Dependency Graph Export & Live Graphviz Rendering (**Shipped**)

- **Headless (`workbook/`)**: `buildDependencyGraph()` + `toMermaid()` / `toDOT()` and `mtsw graph <file> [-f mermaid|dot]` generate text adjacency lists, Mermaid `graph TD` diagrams, and Graphviz DOT graphs.
- **Desktop (`workbench/`)**: `renderDependencyGraph()` (`workbench/diagram.mts`) and `DesktopHost.renderGraph()` annotate nodes by cell type and live execution status using allow-listed DOT attributes and render offline SVG/PNG graphs inside the **Visualize** pane (`#viz-drawer`) via `@danielsimonjr/sciengjs` (`@viz-js/viz`) with zero external binaries or network access.

---

## 9. FourJS UI and 3D rendering

### 9.1 Desktop dependencies (**Shipped**)

Workbench imports each FourJS package directly. The desktop package pins these versions in `workbench/package.json`.

| Direct dependency                     | Version | Workbench use                                                |
| ------------------------------------- | ------- | ------------------------------------------------------------ |
| `@danielsimonjr/fourjs-core`          | `0.2.2` | `EventEmitter` for command dispatch in `renderer.mts`        |
| `@danielsimonjr/fourjs-ui`            | `0.4.0` | Widgets, `mountUI` and the `/editor` subpath for Source mode |
| `@danielsimonjr/fourjs-geometry`      | `0.5.1` | `BufferGeometry`, axes, grids and `exportMeshHierarchyGlb`   |
| `@danielsimonjr/fourjs-materials`     | `0.2.3` | `StandardMaterial` and `UnlitMaterial`                       |
| `@danielsimonjr/fourjs-math`          | `0.3.1` | `Vector3` and color conversions                              |
| `@danielsimonjr/fourjs-scene`         | `0.3.1` | `Scene`, `PerspectiveCamera` and lighting                    |
| `@danielsimonjr/fourjs-render`        | `0.4.1` | `Mesh`, `Renderable` and the `Renderer` interface            |
| `@danielsimonjr/fourjs-render-webgpu` | `0.4.1` | WebGPU adapter probing and rendering                         |
| `@danielsimonjr/fourjs-render-webgl`  | `0.4.1` | WebGL2 context probing and rendering                         |
| `@danielsimonjr/fourjs-render-canvas` | `0.4.1` | Canvas 2D rendering                                          |
| `@danielsimonjr/fourjs-render-svg`    | `0.4.1` | SVG viewport and CPU projection for standalone SVG export    |

### 9.2 Interactive 3D visualization pipeline (**Shipped**)

`workbench/scene3d.mts` exposes three stages:

1. **Scene construction.** `buildScientificScene(spec)` accepts a `Scene3DSpec`. The six supported kinds are `surface` for a height field, `parametric` for a parametric surface, `curve3d` for a tube or polyline, `vectorField` for arrows, `tensorGlyph` for ellipsoids and `spacetime` for light cones and worldlines. The builders use typed arrays for geometry and support `viridis`, `plasma`, `coolwarm` and `grayscale` colormaps.
2. **Backend selection.** `negotiateBackend` probes WebGPU, WebGL2, Canvas 2D and SVG in priority order, honoring a supported preference. `mountSceneViewport` tries lower-priority backends if initialization fails. For scenes with vertex colors or guides that Canvas 2D cannot reproduce, the fallback uses SVG. `renderSceneToSvg` projects a scene on the CPU for headless use.
3. **Interaction and export.** The sandboxed renderer handles orbit, pan, zoom and double-click reset locally. `DesktopHost.exportScene` receives a structured scene specification and uses the Workbench exporters in `scene-export.mts` (Section 14).

**Desktop scope.** The Graph tab shows the active workbook’s dependency graph. The 3D View tab currently opens a 25 × 25 sample surface from `defaultDemoScene()` in `renderer.mts`. SVG, glTF, GLB and USDA export use that scene. On the Graph tab, SVG exports the displayed dependency diagram and DOT saves its source. Reading a scene from the selected `visualization` cell remains **Target / Planned**.

---

# Part 4: Export Engine, UI Integration & API Reference

---

## 10. Input / Output & Export Pipeline

### 10.1 Shipped Format Matrix (Workbench GUI vs. Workbook CLI/API) (**Shipped**)

| Format                  | Direction       | `@danielsimonjr/mathts-workbench` (Desktop GUI)                                   | `@danielsimonjr/mathts-workbook` (CLI & API)                                                | Engine / Notes                                                                                                                                         |
| ----------------------- | --------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `.mtsw` (v1.0 and v2.0) | Input & Output  | **Shipped** (Open, Save, Save As; 4 MiB limit; atomic write; disk conflict check) | **Shipped** (`parseWorkbook`, `serializeWorkbook`, `mtsw new`/`cell`/`strip`/`run --write`) | Hardened `yaml@2.9.0`; comments dropped on canonical rewrite                                                                                           |
| `.mdz` (MDZ 2.0.0)      | Input & Output  | **Shipped** (Open, Save and Save As for workbook v1.0)                            | **Shipped** (`readDocument`, `saveDocument`, `mtsw pack`, `mtsw extract`)                   | Verified source and preview. Explicit consent for each run.                                                                                            |
| `.html` (Static HTML5)  | Output          | **Shipped** (Export button → `DesktopHost.exportHtml`)                            | **Shipped** (`mtsw export --format html`, default)                                          | Offline single-file HTML; native MathML (`@danielsimonjr/mathts-expression`), inline SVG charts (`@danielsimonjr/mathts-plot`), zero external requests |
| `.tex` (LaTeX)          | Output          | **Shipped** (standalone or fragment)                                              | **Shipped** (`toTeX`, `mtsw export --format tex [--fragment]`)                              | Standalone `.tex` or `\input` fragment; `.toTex()` equations + native vector TikZ charts                                                               |
| `.pdf` (PDF)            | Output          | **Shipped** (requires a local LaTeX engine)                                       | **Shipped** (`mtsw export --format pdf -o out.pdf`)                                         | `toTeX(standalone)` → `latexToPdf()` (`@danielsimonjr/mathts-plot/render`); requires local LaTeX engine (does **not** use Puppeteer)                   |
| `.ipynb` (Jupyter)      | Output          | **Shipped**                                                                       | **Shipped** (`mtsw export --format ipynb`)                                                  | Structurally conformant nbformat v4 JSON; inline SVG charts in `display_data`                                                                          |
| `.json` (Run Report)    | Output          | **Shipped** (static status report)                                                | **Shipped** (`mtsw export --format json`, requires execution)                               | The desktop reads cached results. CLI execution of an MDZ archive requires `--run --trust`.                                                            |
| JSON / YAML Doc         | Input           | **Shipped** (structured import)                                                   | **Shipped** (`mtsw import`)                                                                 | Creates a new YAML or MDZ workbook from a structured document.                                                                                         |
| `.lean` (Lean 4)        | Output & Prove  | **Shipped** (export only)                                                         | **Shipped (Preview)** (`mtsw export --format lean`, `mtsw prove`)                           | Optional `@danielsimonjr/mathts-lean`; static rational-identity export + isolated Bubblewrap Linux comparator                                          |
| Mermaid / DOT           | Output          | **Shipped**                                                                       | **Shipped** (`toMermaid`, `toDOT`, `mtsw graph -f mermaid\|dot`)                            | Dependency graph export                                                                                                                                |
| PNG Equation Preview    | Output (In-App) | **Shipped** (`preview.mts` / `preview-worker.mts`)                                | Not in `workbook/` (`mathMLToSVG` wraps MathML in `<svg>`)                                  | Offline `@danielsimonjr/sciengjs` MathML → PNG (scale 2)                                                                                               |

### 10.2 Shipped Static HTML Export (**Shipped**)

1. The renderer sends `current.snapshot()` and `current.token` to `DesktopHost.exportHtml()`, including unsaved edits. This delegates to `exportFormat` with format `html`.
2. The host validates the workbook, opens the native save dialog and calls `exportWorkbookToFormat` with `runBeforeExport: false`.
3. `export-io.mts` renders the report in memory and writes it atomically. No cells execute. For MDZ the report carries a warning and leaves test badges neutral, even when cached values are available.
4. `toHTML()` emits one offline HTML document with escaped content, native MathML and inline SVG plots. Desktop YAML exports use a cached Boolean for a pass or fail badge. A test with only a stored error gets a neutral `○`.

### 10.3 Shipped LaTeX, PDF, Jupyter, JSON & Lean Exporters (**Shipped in `workbook/`**)

HTML, TeX, PDF and Jupyter share `buildRenderDoc()` (`workbook/src/cli/render.ts`). JSON reports come from the run result. Lean export uses a separate static path.

- **LaTeX (`workbook/src/render/tex.ts`)**: `toTeX(doc, { parse, fragment })` emits `amsmath`, `tikz`, `listings`, `xcolor`, `geometry`, and `hyperref` preamble (omitted when `fragment: true`), converts equation cells via `parse(content).toTex()`, and embeds vector TikZ charts via `renderChart(..., 'tikz')`.
- **PDF (`workbook/src/render/pdf.ts`)**: `toPDF()` compiles `toTeX(doc, { parse, fragment: false })` via `latexToPdf()` from `@danielsimonjr/mathts-plot/render`, producing vector TikZ figures without a headless browser.
- **Jupyter (`workbook/src/render/ipynb.ts`)**: `toIpynb()` produces nbformat v4 JSON mapping `markdown` cells to notebook markdown cells and all other cells to code cells with `execute_result`, `error`, or `display_data` (`image/svg+xml`) outputs.
- **Lean 4 Preview (`workbook/src/cli/lean.ts`)**: Exports standalone rational-arithmetic identities (`equation` with `=`/`==`, `test` with `==`, optional `leanWitness`, up to 2,048 chars per identity and 64 identities per batch) without executing cells; `mtsw prove` regenerates claims and verifies them inside an isolated Linux Bubblewrap sandbox when `LEAN_SYSROOT` is set.

### 10.4 Workbench Multi-Format I/O (**Shipped**)

Implemented in `workbench/export-io.mts`, `DesktopHost.exportFormat()`, `DesktopHost.exportScene()`, `DesktopHost.importStructured()`, and the **Export & I/O formats** picker (`#export-options`):

- **Fast In-Process Static Exports**: Static `.html`, `.tex`, `.tex` (fragment), `.ipynb`, `.json`, `.dot`, and `.mmd` run directly in-process via `@danielsimonjr/mathts-workbook` with atomic file writes, dropping starter HTML export latency from **2,161.5 ms → 5.27 ms** (**410× faster**) while matching `mtsw export --no-run` byte-for-byte and preserving MDZ static warnings and neutral test badges.
- **Subprocess CLI & 3D Scene Exports**: `.pdf`, `.lean`, and live `runBeforeExport: true` exports run via the hardened `ELECTRON_RUN_AS_NODE=1` CLI subprocess with path-sanitized errors and `AbortSignal` cancellation; `.gltf`, `.glb`, `.usda`, and `.svg` 3D exports run through `workbench/scene-export.mts`.
- **Structured JSON / YAML Import**: `importStructuredWorkbook()` validates and opens structured JSON/YAML workbooks (matching `mtsw import`) with prototype-pollution checks, 4 MiB bounds, and cycle rejection.

---

## 11. UI Integration

> Anchor `#11-ui-integration` is referenced by [workbench/DESIGN.md](../../../workbench/DESIGN.md). See also the [Workbench README](../../../workbench/README.md) and [Workbench User Guide](../../../workbench/USER_GUIDE.md).

### 11.1 Shipped Desktop Window Layout & Styling (**Shipped**)

The shipped desktop interface (`workbench/index.html`, `workbench/workbench.css`, `workbench/library.css`, `workbench/renderer.mts`, `workbench/worksheet.mts`) implements a focused single-window calculation workbench (default `1360×940`, minimum `820×620`):

```text
┌──────────────────────────────────────────────────────────────────────────────────┐
│ [Σ MathTS Workbench] [📖] [New] [Open] [Save ▾] [Export]   [▶ Run all] [▶ Cell] ⚙│
├──────────────────────┬───────────────────────────────────────────────────────────┤
│  Library (Sidebar)   │ [Getting started • ×] [+]                                 │
│  [🔍 Search library] ├───────────────────────────────────────────────────────────┤
│  Functions|Const|Unit│ Getting started   6 cells          [+ Add cell] [↶] [↷]  │
│  ▾ ARITHMETIC        ├───────────────────────────────────────────────────────────┤
│    ƒ(x) abs(x)       │ # │ Cell        │ Expression                 │ Result │ … │
│    ƒ(x) sqrt(x)      │ 1 │ # n         │ 10                         │     10 │ … │
│  ▾ TRIGONOMETRY      │ 2 │ Σ sum       │ n * (n + 1) / 2            │     55 │ … │
│    ƒ(x) sin(x)       │   │ Uses n      │                            │        │   │
│  ─────────────────── │ 3 │ √ root      │ sqrt(sum)                  │ 7.4162 │ … │
│  Insertion Preview   │ 4 │ ∿ angle     │ sin(30 deg)                │    0.5 │ … │
│  sqrt(9) → 3 [Insert]│ 5 │ ≡ storage   │ 1 KiB to B                 │ 1024 B │ … │
│                      │ 6 │ ✓ check     │ sum == 55                  │✓ Passed│ … │
│                      ├───────────────────────────────────────────────────────────┤
│                      │ ▾ Keypad (FourJS UI Panel + Buttons — 4 rows + Run)       │
│                      ├───────────────────────────────────────────────────────────┤
│                      │ ⇄ Convert  [1] [KiB ▾] [⇄] [B ▾] → 1,024 B      [Insert] │
├──────────────────────┴───────────────────────────────────────────────────────────┤
│ ✓ Ready · Stored results   Active cell · sum      [5 sig. digits ▾] [Radians ▾] │
└──────────────────────────────────────────────────────────────────────────────────┘
```

#### Visual & Accessibility Contract (`workbench.css`, `library.css`, `DESIGN.md`)

- **Color Tokens**: Deep blue-black ink (`--ink: #172536`) on white background, muted slate (`--muted: #566477`), pale gray dividers (`--line: #d6dfe6`), dark teal primary actions (`--teal: #006f5d`), light mint active row/pressed highlight (`--mint: #e4f7ef`), blue numeric/syntax accents (`--blue: #174fc2`), purple result/radical accents (`--purple: #74209d`), and high-contrast crimson (`#ab2639`) for errors and failed assertions.
- **Typography**: System UI sans (`Inter, system-ui, sans-serif`), monospace expressions (`Cascadia Mono, Consolas, DejaVu Sans Mono, monospace`) with tabular numerals, and Lucide line icons (`lucide@^0.577.0`).
- **Responsive Narrow Layout**: Below `1020px` viewport width (`matchMedia('(max-width:1020px)')`), the Library collapses into an overlay drawer toggled by `#library-toggle` without losing the active catalog selection.
- **Accessibility & Keyboard Parity**: Visible `3px` `:focus-visible` outline (`#057a9f`), native `<dialog id="modal">` for focus containment and Escape dismissal, `role="status"` / `role="alert"` live regions, and single-path mutation for pointer and keyboard actions.

#### Keyboard Shortcuts (`workbench/renderer.mts`)

| Shortcut                          | Command ID | Action                                            |
| --------------------------------- | ---------- | ------------------------------------------------- |
| `Ctrl`/`⌘` + `N`                  | `new`      | Create a blank workbook tab                       |
| `Ctrl`/`⌘` + `O`                  | `open`     | Open a `.mtsw` or `.mdz` workbook                 |
| `Ctrl`/`⌘` + `S`                  | `save`     | Save current workbook                             |
| `Ctrl`/`⌘` + `Shift` + `S`        | `save-as`  | Save a copy in the current format                 |
| `Ctrl`/`⌘` + `W`                  | `close`    | Close active tab (prompts if dirty)               |
| `Ctrl`/`⌘` + `Enter`              | `run-cell` | Run active cell and its prerequisites             |
| `Ctrl`/`⌘` + `Shift` + `Enter`    | `run-all`  | Run all cells in dependency order                 |
| `Ctrl`/`⌘` + `Z`                  | `undo`     | Undo worksheet edit                               |
| `Ctrl`/`⌘` + `Shift` + `Z` or `Y` | `redo`     | Redo worksheet edit                               |
| `Escape`                          | —          | Dismiss dialog/library drawer, or stop active run |

---

### 11.2 FourJS command bus and widgets (**Shipped**)

The browser bundle (`dist/renderer.js`) imports commands and widgets from the two direct dependencies in Section 9.1.

1. **Unified Command Event Bus (`workbench/renderer.mts`)**:

   ```ts
   import { EventEmitter } from '@danielsimonjr/fourjs-core';

   const commands = new EventEmitter<{ command: string }>();
   commands.on('command', (id) => {
     void command(id).catch(report);
   });
   ```

   The command bar, worksheet toolbar, keypad Run button and keyboard shortcuts dispatch commands through this `EventEmitter`.

2. **Library Category Tabs (`workbench/library.mts`)**:

   ```ts
   import { OptionGroup, mountUI } from '@danielsimonjr/fourjs-ui';

   const group = new OptionGroup({
     role: 'tablist',
     label: 'Library categories',
     options: ['Functions', 'Constants', 'Units'],
     selected: current,
     onChange(name) {
       /* switch category, re-render list, view.update() */
     },
   });
   const view = mountUI(group, tabs, {
     styles: false,
     auto: false,
     decorate(widget, button) {
       if (widget.role !== 'tab') return;
       button.setAttribute('id', 'lib-' + widget.label);
       button.setAttribute('aria-controls', list.id);
     },
   });
   ```

3. **Collapsible 4-Row Scientific Keypad (`workbench/library.mts`)**:

   ```ts
   import { Button, Panel, mountUI } from '@danielsimonjr/fourjs-ui';

   const root = new Panel({ role: 'group', label: 'Scientific keypad' });
   for (const [index, items] of keypadRows.entries()) {
     const row = new Panel();
     root.add(row);
     for (const [label, source] of items) {
       const button = new Button({ label });
       button.on('uiactivate', () => actions.insert(...insertion(source, actions.degrees())));
       row.add(button);
     }
     if (index === keypadRows.length - 1) {
       const run = new Button({ label: 'Run' });
       run.on('uiactivate', actions.run);
       row.add(run);
     }
   }
   mountUI(root, keys, { styles: false, auto: false, decorate });
   ```

4. **Intentional Hybrid DOM Boundary**:
   - `mountUI(..., { styles: false, auto: false, decorate })` projects semantic ARIA roles/elements while delegating visual styling entirely to `workbench.css` and `library.css`.
   - Notebook uses a native `<textarea>` over an `aria-hidden` syntax layer. Visible cells request local SciEngJS equation previews through a single queue. A failed preview leaves the source readable. Notes use text nodes and a small set of formatting elements.

---

### 11.3 Scientific Catalog, Keypad & Unit Conversion (**Shipped**)

`workbench/catalog.mts` ships a static, reviewed catalog (verified end-to-end against the real `@danielsimonjr/mathts-workbook` executor in `workbench/library.test.mts`) so the full MathTS evaluator stays out of the browser renderer bundle:

- **Functions (7 groups, 34 entries)**: Arithmetic (`abs`, `ceil`, `floor`, `round`, `sqrt`), Trigonometry (`sin`, `cos`, `tan`), Statistics (`mean`, `median`, `std`, `variance`, `sum`, `prod`), Powers and logs (`cbrt`, `nthRoot`, `exp`, `log`, `log10`, `log2`), Integers (`factorial`, `combinations`, `permutations`, `gcd`, `lcm`, `mod`), Vectors and matrices (`det`, `dot`, `norm`, `transpose`), and Complex numbers (`complex`, `conj`, `re`, `im`).
- **Constants (3 groups, 20 entries)**: Mathematics (`pi`, `e`, `i`, `tau`, `phi`, `SQRT2`, `LN2`), Physics (`gravity`, `speedOfLight`, `planckConstant`, `reducedPlanckConstant`, `gravitationConstant`, `electricConstant`, `magneticConstant`, `elementaryCharge`, `electronMass`, `protonMass`), and Thermodynamics (`avogadro`, `boltzmann`, `gasConstant`).
- **Units (15 dimensional groups, 83 entries)**: Information (both SI decimal `kB`–`PB` and IEC binary `KiB`–`PiB`, plus `bit`, `B`), Length, Mass, Time, Temperature, Angle, Speed, Acceleration, Area, Volume, Pressure, Energy, Power, Force, and Frequency.
- **Smart Insertion (`insertion(source, degrees)`)**: Selects the first argument placeholder automatically without splitting vector/matrix literals; when keypad angle mode is set to **Degrees**, `sin`/`cos`/`tan` insert explicit degree units (e.g., `sin(30 deg)` with `30` selected) so mathematical source remains self-contained and independent of local UI preferences.
- **Safe Unit Conversion Strip**: Validates numeric input (`conversionValue()` accepts finite signed decimals and scientific notation only) and case-sensitive compatible unit pairs (`validPair()`) before calling `window.workbench.convert(value, from, to)` → `new Unit(value, from).toNumeric(to)` in `DesktopHost`.

---

### 11.4 FourJS-UI Shell Expansion (**Shipped**)

`workbench/fourjs-shell.mts` imports `Button`, `Label`, `OptionGroup`, `Panel`, `Toggle` and `mountUI` directly from `@danielsimonjr/fourjs-ui`. It mounts the widgets with `{ styles: false, auto: false }` so the desktop stylesheet controls their appearance.

- **Tabbed Visualization Pane (`mountVisualizationPane`)**: Docked `#viz-drawer` with `Output | Graph | 3D View` tabs, live backend badge, and quick `.svg`/`.gltf`/`.glb`/`.usda`/`.dot` export controls.
- **Multi-Format Export Picker (`mountExportPicker`)**: Retained modal format list covering all document, diagram, and 3D export formats plus structured JSON/YAML import.
- **Execution Backend & Timing Controls (`mountBackendControls`)**: Retained radiogroup (`JS (f64)`, `WASM`, `WebGPU (f32)`), per-cell timing overlay switch, and live diagnostics readout embedded in the Settings dialog.
- **Source editor** uses `createEditor` from `@danielsimonjr/fourjs-ui/editor` for one cell at a time. The renderer registers a local MathTS language provider with completions and hover help for catalog entries, units and explicit inputs. Disposing the view releases its observer, model, language registry and preview requests. The build includes the stylesheet digest from the pinned editor in the content security policy.
- **Navigator** searches cell IDs, source, types and row numbers. It links direct inputs and dependents, lists missing references and current failures, and clears outdated results after edits. Switching between Notebook and Source keeps the selection without changing the file format.

---

## 12. Public & Internal API Reference

### 12.1 `@danielsimonjr/mathts-workbench` Programmatic API (**Shipped**)

Selected exports from `workbench/index.mts` (`@danielsimonjr/mathts-workbench`) are available without Electron at import time.

```ts
// Host & file dialog abstraction
export { DesktopHost, suggestedName, type Dialogs } from './host.mjs';

// Per-tab immutable document model
export { Sheet, blank, starter } from './model.mjs';

// Isolated SciEngJS equation preview worker wrapper
export { preview, previewEquation } from './preview.mjs';

// Scientific rendering and I/O
export { renderDependencyGraph, renderSciEngDiagram } from './diagram.mjs';
export { exportWorkbookToFormat, importStructuredWorkbook } from './export-io.mjs';
export { buildScientificScene, mountSceneViewport, renderSceneToSvg } from './scene3d.mjs';
export {
  exportSceneGltf,
  exportSceneGlb,
  exportSceneUsda,
  exportSceneSvg,
} from './scene-export.mjs';

// Static scientific catalog & keypad helpers
export {
  catalog,
  conversionValue,
  insertion,
  keypadRows,
  unitGroups,
  validPair,
  type Entry,
  type Insertion,
  type UnitGroup,
} from './catalog.mjs';

// IPC / host bridge contract types
export type { OpenFile, Result, Run, SaveFile, Workbench } from './contract.mjs';
```

Core bridge interface (`workbench/contract.mts`):

```ts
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

### 12.2 `@danielsimonjr/mathts-workbook` Runtime API (**Shipped**)

Exported from `workbook/src/index.ts` (`@danielsimonjr/mathts-workbook`):

- **Types**: `Workbook`, `DocumentFile`, `Cell`, `CellType`, `ExecutionMode`, `WorkbookMetadata`, `RuntimeConfig`, `ParseResult`, `WorkbookEvent`, `CellResult`, `RunResult`, `DependencyNode`, `DependencyGraph`, `RenderDoc`, `RenderCell`, `ToTexOptions`, `CellPosition`, `RemoveResult`, `MathSvgOptions`, `RunWorkbookWithTimeoutOptions`, `SerializedCellResult`, `SerializedRunResult`.
- **Document & Format I/O**: `parseWorkbook`, `serializeWorkbook`, `stripOutputs`, `detectCellType`, `readDocument`, `saveDocument`, `packWorkbook`, `extractWorkbook`.
- **Immutable Cell Editing**: `addCell`, `editCell`, `removeCell`, `moveCell`, `renameCell`, `setMetadata`.
- **Dependency Graph**: `buildDependencyGraph`, `topologicalSort`, `getDependents`, `detectCycles`, `getAncestors`, `toMermaid`, `toDOT`.
- **Execution & Session**: `WorkbookExecutor`, `createExecutor`, `runWorkbookWithTimeout`, `WorkbookTimeoutError`, `Session`, `handleRequest`.
- **Formatting & Rendering**: `formatResult`, `toTeX`, `mathMLToSVG`.
- **Contract Constants**: `SCHEMA_VERSION`, `VERSION`.

### 12.3 CLI Entry Points (**Shipped**)

| Binary             | Package                                                           | Commands / Behavior                                                                                                                                                                                                |
| ------------------ | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `mathts-workbench` | `@danielsimonjr/mathts-workbench` (`workbench/cli.mts`)           | Resolves installed `electron` binary and launches `dist/main.mjs`                                                                                                                                                  |
| `mtsw`             | `@danielsimonjr/mathts-workbook` (`workbook/src/cli/dispatch.ts`) | `run`, `describe`, `validate`, `graph`, `strip`, `new`, `import`, `capabilities`, `templates`, `cell <add\|edit\|rm\|move\|rename>`, `functions`, `meta <get\|set>`, `pack`, `extract`, `export`, `prove`, `serve` |

---

## 13. Verification & Test Architecture (**Shipped**)

The Workbench workflow checks four parts of `@danielsimonjr/mathts-workbench`. See [Workbench testing and smoke tests](../../../workbench/README.md#testing--smoke-tests).

1. **Unit & Integration Suite (`bunx turbo run typecheck test --filter=@danielsimonjr/mathts-workbench`)** — runs `workbench/run-tests.mjs` against compiled `dist/*.test.mjs`:
   - `model.test.mts` covers tab state, undo and redo, dependency validation, cancellation races, stored verdicts and typed results.
   - `host.test.mts` covers overlapping file requests, timeouts, released tokens, disk conflicts, YAML normalization, run cancellation, HTML export and unit conversion.
   - `library.test.mts`: Evaluates every catalog entry and keypad template against the real `@danielsimonjr/mathts-workbook` executor; verifies SI/IEC unit conversions and allowlist rejection (`validPair`, `conversionValue`).
   - `preview.test.mts`: Verifies local workspace externals in built bundles, rejects empty/oversized/HTML inputs, verifies real `@danielsimonjr/sciengjs` PNG output magic bytes/bounds, single-slot concurrency, and `AbortSignal` cancellation.
2. **End-to-End Desktop Smoke Suite (`bun run --filter @danielsimonjr/mathts-workbench smoke`)** — drives the built Electron binary via Playwright (`workbench/smoke.mjs`) in a disposable user-data directory:
   - Asserts `BrowserWindow` security flags (`sandbox: true`, `nodeIntegration: false`, `contextIsolation: true`, `webSecurity: true`) and absence of privileged globals in the renderer.
   - Exercises real SciEngJS equation preview modal, live editing, stale invalidation, single-cell and full-sheet runs, failed test assertions, `Ctrl+S` focus preservation, YAML and MDZ saves, MDZ consent and cancellation, and static HTML export.
   - Supports `WORKBENCH_SCREENSHOT=/abs/path.png` for deterministic window captures.
3. **Installed packages** — `workbench/installed-workbook.mjs` and `workbench/installed-workbench.mjs` run against packed installations on Linux, macOS and Windows. The Workbench check creates and edits an MDZ archive through `DesktopHost`, reopens it and verifies the title and document ID.
4. **Browser app** — Run `bun run build:web` and `bun run test:web` in `workbench/`. The suite type-checks the browser source, exercises bundled workers and file operations, and loads the built site under `/MathTS/Workbench/` in Chromium to check the mobile layout and offline use.

---

# Part 5: 3D Scene Export Formats & Acceleration Backends

---

## 14. Canonical Visualization & 3D Scene Export Formats (**Shipped**)

`workbench/scene-export.mts` implements `exportSceneGltf`, `exportSceneGlb`, `exportSceneUsda` and `exportSceneSvg`. The functions read FourJS geometry and use the geometry package’s `exportMeshHierarchyGlb` helper for binary glTF. SVG export delegates to `renderSceneToSvg`. Workbook exports go through `workbench/export-io.mts`.

| Format            | Extension | MIME Type             | Engine                                                                  | Status      | Primary Use                                             |
| ----------------- | --------- | --------------------- | ----------------------------------------------------------------------- | ----------- | ------------------------------------------------------- |
| LaTeX             | `.tex`    | `application/x-latex` | `@danielsimonjr/mathts-expression` + `mathts-workbook`                  | **Shipped** | Symbolic equations, publication documents, TikZ figures |
| Graphviz DOT      | `.dot`    | `text/vnd.graphviz`   | `mathts-workbook` (`toDOT`) + `@danielsimonjr/sciengjs` (`@viz-js/viz`) | **Shipped** | Dependency graphs, tensor networks, structured diagrams |
| SVG               | `.svg`    | `image/svg+xml`       | `@danielsimonjr/mathts-plot` + `@danielsimonjr/fourjs-render-svg`       | **Shipped** | Scalable 2D charts and projected 3D vector graphics     |
| glTF (JSON)       | `.gltf`   | `model/gltf+json`     | `@danielsimonjr/fourjs-geometry` (`exportSceneGltf`)                    | **Shipped** | Human-readable, Git-diffable 3D scientific scenes       |
| GLB (Binary glTF) | `.glb`    | `model/gltf-binary`   | `@danielsimonjr/fourjs-geometry` (`exportSceneGlb`)                     | **Shipped** | Compact binary 3D scenes for web/report delivery        |
| USD ASCII         | `.usda`   | `application/vnd.usd` | `@danielsimonjr/fourjs-geometry` (`exportSceneUsda`)                    | **Shipped** | Exchange scene geometry with OpenUSD tools              |

`selectCanonicalFormat(artifactType, targetWorkflow?)` implements the decision tree programmatically.

### Format Selection Decision Tree (**Shipped**)

```mermaid
flowchart TD
  Start["Artifact Type"] --> QMath{"Symbolic math / equation?"}
  QMath -->|Yes| Tex[".tex (LaTeX / MathML / SciEngJS PNG)"]
  QMath -->|No| QGraph{"2D graph / network?"}
  QGraph -->|Yes| Dot[".dot (Graphviz via SciEngJS)"]
  QGraph -->|No| QChart{"2D chart / plot?"}
  QChart -->|Yes| Svg[".svg / TikZ (@danielsimonjr/mathts-plot)"]
  QChart -->|No| Q3D{"3D scene (FourJS)?"}
  Q3D -->|No| Fallback[".svg fallback"]
  Q3D -->|Yes| QTarget{"Target workflow?"}
  QTarget -->|"Compact web delivery"| Glb[".glb (FourJS binary glTF)"]
  QTarget -->|"Diffable / inspectable 3D"| Gltf[".gltf (FourJS JSON glTF)"]
  QTarget -->|"Production / physics / layers"| Usda[".usda (USD ASCII)"]
```

---

## 15. WASM & WebGPU Acceleration Integration

### 15.1 Shipped MathTS Acceleration Architecture (**Shipped in Core Packages**)

Across the MathTS monorepo, computation acceleration follows a measured four-tier model: **JS → parallel (worker pool) → WASM (AssemblyScript) → WebGPU (`f32`, opt-in)**:

- **AssemblyScript WASM (`assembly/src/`, `mathts-as.wasm`)**: The **sole** WASM backend for MathTS (SHA-384 verified before instantiation). `@danielsimonjr/mathts-matrix` loads it via `backendManager.initialize()` for SIMD matrix multiplication (`>= 13,824` flops). `@danielsimonjr/mathts-functions` ships WASM bridges governed by measured dispatch thresholds (`functions/src/wasm/policy.ts`), remaining on JS by default unless loaded.
- **WebGPU (`@danielsimonjr/mathts-gpu`)**: Strictly opt-in (`enableGpu()`), trading `f64` for `f32` precision only above per-kernel measured thresholds (`GPU_MIN_ELEMENTS = 65,536` for fused element-wise chains; `262,144` for FFT), with never-throw fallback to CPU.
- **Workbook and Workbench execution** — The default backend uses the MathTS JavaScript expression engine. The execution preference in Settings is separate from the viewport rendering backend selected in Section 9.2.

### 15.2 Workbench Backend Controls & Diagnostics (**Shipped**)

Implemented in `workbook/src/execution/backend.ts`, `workbench/fourjs-shell.mts`, `workbench/host.mts`, and `workbench/renderer.mts`:

- **Per-Session Backend Preference**: Users choose `JS (f64)` (default bit-identical `f64`), `WASM` (AssemblyScript `mathts-as.wasm` where measured faster), or `WebGPU (f32)` (explicit opt-in to `f32` compute shaders with precision notice) in **Settings**, stored strictly in local session preferences (`localStorage`) without mutating workbook mathematical source.
- **Per-Cell Timing Overlay**: Optional wall-clock execution duration (`durationMs`) toggle in **Settings** and detailed timing readout in the result inspection dialog and Output pane.
- **Backend default** — `configureBackend()` consults `MATHTS_BACKEND` (`js`, `wasm` or `webgpu`) when called without an explicit preference. An explicit preference takes priority. When a requested backend is unavailable, `getBackendDiagnostics()` reports the fallback to JavaScript.

---

_End of MathTS Scientific Workbench Design Specification v3.0.0_
