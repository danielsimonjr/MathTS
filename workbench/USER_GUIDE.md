# MathTS Workbench User Guide

**MathTS Workbench** (`@danielsimonjr/mathts-workbench`) opens and runs scientific workbooks (`.mtsw` and `.mdz`). Use **Notebook** to read equations and results together, **Source** to edit a single cell, and **Navigator** to follow dependencies and find problems. Opening, editing and previewing a workbook never runs its cells.

[Open Workbench in your browser](https://danielsimonjr.com/MathTS/Workbench/) · [Install the web app](#install-the-web-app) · [Download the desktop app](#desktop-downloads) · [Try the starter workbook](#try-a-change-in-the-starter-workbook)

## Contents

1. [Getting Started & Window Layout](#1-getting-started--window-layout)
2. [Tabs & Multi-Workbook Workflow](#2-tabs--multi-workbook-workflow)
3. [Application Menus & Toolbar Reference](#3-application-menus--toolbar-reference)
4. [Keyboard Shortcuts Reference](#4-keyboard-shortcuts-reference)
5. [Working with Cells](#5-working-with-cells)
6. [Running Cells & Workbooks](#6-running-cells--workbooks)
7. [Equation Preview (SciEngJS)](#7-equation-preview-sciengjs)
8. [Scientific Tools: Library, Keypad & Unit Converter](#8-scientific-tools-library-keypad--unit-converter)
9. [Opening and Saving Workbooks](#9-opening-and-saving-workbooks)
10. [Multi-Format Export, 3D Scenes & Structured Import](#10-multi-format-export-3d-scenes--structured-import)
11. [Settings, Undo & Redo](#11-settings-undo--redo)
12. [Troubleshooting & Error States](#12-troubleshooting--error-states)
13. [Related Documentation](#13-related-documentation)

---

## 1. Getting Started & Window Layout

### Install the web app

1. Open [MathTS Workbench](https://danielsimonjr.com/MathTS/Workbench/) online in a modern browser. You can start with **Getting started** immediately. Files, calculations and previews stay on your device.
2. To add the progressive web app (PWA) to your device, select **Install** in the command bar and choose **Install web app** if offered. On Android and desktop, your browser may offer **Install app** or **Add to Home screen** in its own menu. On iPhone or iPad, open the page in Safari and choose **Share → Add to Home Screen**.
3. In the window you plan to use offline, open **Install** and wait for **Ready offline**. This caches the editor, calculation engine and tools. [Save your workbook](#browser-file-handling) separately before closing the page. **Reference** opens the online function reference.

If offline preparation fails, reopen Workbench online. Clearing site data or running low on storage can remove the cached app. To pick up a new version, save your work, close all Workbench windows and browser tabs, then reopen online.

On narrow screens, use **File** for new, open, save, export and import actions. Tap **Convert** to expand the unit converter. Open **Settings** to change precision or keypad angles when the status bar controls are hidden. Browser menus and keyboard shortcuts vary by device.

### Desktop downloads

In the web app, open **Install** and find **Desktop app**. If it shows a releases link, look for a [Workbench release](https://github.com/danielsimonjr/MathTS/releases?q=mathts-workbench) with the asset for your system. Download that file and `SHA256SUMS` from the **same release**. The desktop builds include Electron.

| System                   | Download                            | After verifying the file                                                                                                        |
| ------------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Windows x64              | `MathTS-Workbench-Setup-x64.exe`    | Run the installer for your account, then launch MathTS Workbench from Start.                                                    |
| Mac with Apple silicon   | `MathTS-Workbench-arm64.dmg`        | Open the disk image and drag MathTS Workbench to Applications.                                                                  |
| Mac with Intel processor | `MathTS-Workbench-x64.dmg`          | Open the disk image and drag MathTS Workbench to Applications.                                                                  |
| Linux x64                | `MathTS-Workbench-linux-x64.tar.gz` | Extract the archive, keep the directory together and launch `MathTS-Workbench-linux-x64/mathts-workbench` as your regular user. |

Before opening the installer or archive, calculate its SHA-256 digest in the download folder. Use the command for your system and compare the full result with the line for that filename in `SHA256SUMS`. Letter case does not matter. If the digests differ, discard the file.

- **Windows PowerShell** — `Get-FileHash -Algorithm SHA256 .\MathTS-Workbench-Setup-x64.exe`
- **macOS Terminal** — `shasum -a 256 MathTS-Workbench-arm64.dmg` or `shasum -a 256 MathTS-Workbench-x64.dmg`
- **Linux terminal** — `sha256sum MathTS-Workbench-linux-x64.tar.gz`

Checksums detect a different file. Publisher verification is separate. Windows builds are unsigned. macOS builds use an ad hoc signature and lack Apple notarization. If your system blocks installation or launch, use the [web app](https://danielsimonjr.com/MathTS/Workbench/).

On Linux, the extracted app needs the system libraries and sandbox support required by Electron. Some distributions restrict unprivileged user namespaces for downloaded applications. If you see a sandbox error, keep sandboxing enabled and use the web app or ask your administrator about the distribution's application policy.

### Launch from source or npm

The developer launcher requires **Node.js ≥ 22.12** and **Electron**. See the [package installation instructions](README.md#standalone--package-installation) for npm commands.

**From a MathTS monorepo checkout** (run from the repository root):

```sh
bun install --frozen-lockfile
bunx turbo run build --filter=@danielsimonjr/mathts-workbench
bun run --filter @danielsimonjr/mathts-workbench start
```

**From an installed package** (`mathts-workbench` binary):

```sh
npx mathts-workbench
# or, if installed globally:
mathts-workbench
```

> Each window starts with **Getting started**. The launcher forwards arguments to Electron. Use **Open** (`Ctrl+O` / `⌘+O`) to choose a workbook instead of passing its path on the command line.

If Electron is not installed when invoking `mathts-workbench`, the CLI exits with:

> `MathTS Workbench requires Electron. Install it (for example: npm install electron) and try again.`

### Default Startup Workbook (`Getting started`)

When Workbench opens, it displays one tab titled **Getting started** with cell `sum` pre-selected and six pre-populated cells carrying stored results (opening a workbook never executes code automatically):

| #   | Cell ID   | Type   | Expression        | Depends on | Stored output                                                        |
| --- | --------- | ------ | ----------------- | ---------- | -------------------------------------------------------------------- |
| 1   | `n`       | `code` | `10`              | —          | `10`                                                                 |
| 2   | `sum`     | `code` | `n * (n + 1) / 2` | `n`        | `55`                                                                 |
| 3   | `root`    | `code` | `sqrt(sum)`       | `sum`      | `7.416198487095663` (shown as `7.4162` at default 5-digit precision) |
| 4   | `angle`   | `code` | `sin(30 deg)`     | —          | `0.5`                                                                |
| 5   | `storage` | `code` | `1 KiB to B`      | —          | `1024 B`                                                             |
| 6   | `check`   | `test` | `sum == 55`       | `sum`      | `✓ Passed` (`true`)                                                  |

The status bar initially reads **`Ready · Stored results`** and **`Active cell · sum`**.

### Try a change in the starter workbook

1. Open **Navigator** using the toolbar or `Ctrl+P` (`⌘+P` on macOS). Type `#1` and press `Enter` to jump to `n`.
2. Replace `10` with `11`. The results of `n`, `sum`, `root` and `check` become **Stale**. The independent angle and storage calculations keep their values.
3. Choose **Run all**. The new sum is `66`, so the test `sum == 55` fails.
4. Open the Navigator again, clear the search and choose **Problems**. Select `check`. Choose **Source** (`Ctrl+E` or `⌘+E`), change the expected value to `66` and choose **Run cell**. Workbench recalculates `n` and `sum` before checking the assertion. The test now shows **✓ Passed**.
5. Switch back to **Notebook**. In the Navigator, choose **Outline** to see every cell again.

### Desktop window dimensions and security

- **Initial size:** up to `1360 × 940` content pixels (clamped to the primary display's work area), minimum `820 × 620`.
- **Window title:** `<Workbook Title> — MathTS Workbench`, switching to `<Workbook Title> • MathTS Workbench` whenever the active tab has unsaved changes.
- **Sandboxed renderer.** Electron runs with `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` and `webSecurity: true`. The Content Security Policy blocks resources by default, allows local scripts and permits the bundled editor stylesheet by its hash. Workbench denies external navigation, pop-ups and webviews. The renderer receives opaque document tokens in place of raw file paths.

### Window Anatomy

- The **command bar** contains file, export and run actions. The **tabs** below it switch workbooks.
- The **Library** sits on the left. At widths up to 1,020 px, use the book button to open it as a drawer.
- The **worksheet toolbar** switches between Notebook and Source. **Graph** opens the output, dependency graph and 3D pane. Narrow layouts show some commands as icons.
- The **Navigator** sits on the right. At widths up to 1,210 px it starts closed and overlays the worksheet when opened. Choosing a cell dismisses the overlay.
- **Keypad** starts collapsed below the worksheet. The **converter** and the **status bar** provide unit conversion, run status, active cell, precision and keypad angle controls.

---

## 2. Tabs & Multi-Workbook Workflow

Each workbook tab has its own cells, selection, Notebook or Source view, undo history, execution state, stale markers and file association. The editor view is remembered while the tab stays open.

### Creating, Opening & Switching Tabs

- **New blank tab:** Click **New** in the command bar, click the **`+`** (**New tab**) button at the right end of the tab strip, or press `Ctrl+N` (`⌘+N` on macOS). New tabs are named `Untitled 1`, `Untitled 2`, … and start with a single empty `code` cell (`cell1`).
- **Open a file into a new tab:** Click **Open** or press `Ctrl+O` (`⌘+O`). Selecting a `.mtsw` or `.mdz` file opens it in a new tab labeled with the filename (for example, `lightspeed.mtsw`) and switches focus to it.
- **Switch tabs:** Click any tab in the tab strip. The active tab is highlighted with a white background that merges into the worksheet toolbar and scrolls into view automatically.

### Tab Indicators (Unsaved Changes & Running State)

| Indicator                                            | Meaning                                                                                                                                                                                                                                                                           |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`•`** after tab name (e.g., `lightspeed.mtsw •`)   | The tab has unsaved changes relative to its initial or last-saved snapshot. **Running cells and producing new or changed results also marks the tab dirty**, because both workbook formats store results. Undoing all edits back to the saved state clears the dot automatically. |
| **`…`** after tab name (e.g., `lightspeed.mtsw • …`) | A calculation is currently executing in the background for this tab.                                                                                                                                                                                                              |

You can switch to another tab while a calculation is running; the background run continues to completion, stores its results in that tab, and clears the `…` indicator when done.

### Closing Tabs & Windows

- **Close active or specific tab:** Click the **`×`** button on a tab, or press `Ctrl+W` (`⌘+W`) to close the active tab.
  - If a save is currently in progress on that tab, closing is blocked and the status bar displays **`Wait for the save to finish`**.
  - If the tab has unsaved changes, a **Save changes?** dialog prompts:
    > _Closing `<name>` will discard unsaved changes._
    > Buttons: **Cancel** | **Discard** (red) | **Save** (teal — saves first and closes only if the save succeeds without remaining dirty).
  - Closing a tab with an active run cancels its calculation worker. Closing a file-backed tab releases its document token in the host process.
  - Closing the **last remaining tab** automatically opens a fresh `Untitled N` blank tab so the window always has an active worksheet.
- **Closing the desktop window:** If one or more tabs have unsaved changes, a native warning dialog appears:
  > **Discard unsaved changes in this window?**
  > _Choose Cancel to return to your workbooks and save your changes._
  > Buttons: **Cancel** (default) | **Discard changes**.

In a browser, save before navigating away, reloading or closing. The browser may suppress exit warnings, especially on mobile. When you see **Download requested**, check for the new file in your downloads before leaving.

On desktop, wait for **Saved** before closing the window. Closing can interrupt a file read or the preparation of a save. Once a write has begun, it can finish even after the window closes.

### Duplicate files on desktop

Workbench allows opening the same `.mtsw` or `.mdz` file in more than one tab (each tab receives its own document token and records the file's SHA-256 digest at open/save time). Save conflict protection depends on whether the target path is the tab's own already-linked file:

- **Save** to a linked path is allowed even when another tab has the same file open. Workbench checks that the on-disk SHA-256 digest still matches the snapshot from this tab’s last open or save. If a different tab or application has changed the file, use **Save as** to keep your edits in a new file.
- If an MDZ cell has comments or display settings, save its new ID before changing its contents or renaming another cell. Workbench keeps those notes on the renamed cell. If you need to reuse the ID for an unrelated cell, save the deletion before creating its replacement.
- **Saving an unlinked tab or using Save as…:** Choose an unused path. If the target path is already linked to another open tab, Workbench rejects the save with **`The target is already open in another tab.`**

---

## 3. Application Menus & Toolbar Reference

### Desktop application menu

Workbench deliberately installs a minimal native Electron menu (`autoHideMenuBar: true` on Windows/Linux, where the menu bar stays hidden unless toggled with `Alt`):

- **macOS (`darwin`):** Standard **App** menu (`appMenu`: About, Hide, Quit, etc.) and **Edit** menu (`editMenu`: Undo, Redo, Cut, Copy, Paste, Select All, etc.).
- **Windows / Linux:** **Edit** menu (`editMenu`) only.

There is no native Reload menu item (preventing accidental reloads that would bypass unsaved-changes prompts), and all workbook actions live in the command bar, worksheet toolbar, and keyboard shortcuts.

### Top Command Bar (`#commands`)

| Control                                                         | Label / Tooltip                                         | Enabled / Visible State                                             | Behavior                                                                                                                                                                                                                                                                                                                                                                                  |
| --------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Toggle library** (`#library-toggle`)                          | `Toggle library` (book icon)                            | Visible only on compact windows (`≤ 1020 px` wide)                  | Opens or closes the slide-over Library drawer and focuses the search input when opened.                                                                                                                                                                                                                                                                                                   |
| **New** (`#new`)                                                | `New` / `New workbook`                                  | Always enabled                                                      | Creates a new `Untitled N` tab with one empty `code` cell (`cell1`).                                                                                                                                                                                                                                                                                                                      |
| **Open** (`#open`)                                              | `Open` / `Open workbook`                                | Always enabled                                                      | Opens the native `.mtsw` / `.mdz` picker and loads the chosen workbook into a new tab.                                                                                                                                                                                                                                                                                                    |
| **Save** (`#save`)                                              | `Save` / `Save workbook`                                | Always enabled (in-flight saves on the same tab are deduplicated)   | Saves to the linked workbook, or opens the **Save workbook** dialog if the tab has not been saved yet. May prompt to confirm YAML normalization (see [Section 9](#9-opening-and-saving-workbooks)).                                                                                                                                                                                       |
| **Save options** (`#save-options`)                              | `Save options` (chevron beside **Save**)                | Always enabled                                                      | Choose **Save as YAML (.mtsw)…** to create a copy. For v1.0 workbooks, **Save as MDZ (.mdz)…** is also available.                                                                                                                                                                                                                                                                         |
| **Export** (`#export`) + **Export formats** (`#export-options`) | `Export` + chevron dropdown                             | Always enabled (one export at a time)                               | Clicking **Export** writes an offline static HTML5 report in-process. Clicking the chevron opens **Export & I/O formats** for HTML, LaTeX (`.tex` standalone or fragment), PDF (`.pdf`), Jupyter (`.ipynb`), JSON report (`.json`), Lean 4 (`.lean`), Graphviz (`.dot`), Mermaid (`.mmd`), 3D scenes (`.gltf`, `.glb`, `.usda`, `.svg`), and **Import structured JSON / YAML workbook…**. |
| **Run all** (`#run-all`)                                        | `Run all` / `Run all (Ctrl or Command + Shift + Enter)` | Disabled while the active tab is running or has `0` cells           | Executes every cell in the active tab in topological dependency order.                                                                                                                                                                                                                                                                                                                    |
| **Run cell** (`#run-cell`)                                      | `Run cell` / `Run cell (Ctrl or Command + Enter)`       | Hidden while running; disabled when no cell is selected             | Executes the selected cell and all of its transitive dependencies in order.                                                                                                                                                                                                                                                                                                               |
| **Stop** (`#stop`)                                              | `Stop` (red danger button)                              | Shown in place of **Run cell** only while the active tab is running | Cancels the active tab's calculation and terminates its worker thread.                                                                                                                                                                                                                                                                                                                    |
| **Settings** (`#settings`)                                      | `Settings` (gear icon)                                  | Always enabled                                                      | Opens the **Settings** dialog to configure **Result precision** and **Keypad angles**, and review shortcut reminders.                                                                                                                                                                                                                                                                     |

### Worksheet Toolbar (`#toolbar`)

| Control                                    | Label / Tooltip                                             | Enabled State                                      | Behavior                                                                                                                                    |
| ------------------------------------------ | ----------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Workbook title** (`#title`)              | Displays `metadata.title` (or tab name) / `Rename workbook` | Always enabled                                     | Opens the **Rename workbook** dialog (`Title` field + **Cancel** / **Apply**). Updates `metadata.title`, window title, and undo history.    |
| **Cell count** (`#count`)                  | `<N> cell` / `<N> cells`                                    | Read-only indicator                                | Live count of cells in the active workbook.                                                                                                 |
| **Notebook** / **Source**                  | `Ctrl/⌘+E`                                                  | Source requires a selected cell                    | Switch between the whole notebook and the selected cell's source.                                                                           |
| **Graph** (`#viz-toggle`)                  | `Toggle dependency graph and 3D visualization pane`         | Always enabled                                     | Toggle the pane with **Output**, **Graph** and **3D View**.                                                                                 |
| **Toggle navigator** (`#navigator-toggle`) | `Ctrl/⌘+P` to find cells                                    | Always enabled                                     | Show or hide the outline, problems and dependency links.                                                                                    |
| **Add cell** (`#add`)                      | `Add cell`                                                  | Always enabled                                     | Opens the **Add cell** dialog with the 6 v1.0 cell types (plus `tensor`, `import`, and `export` once upgraded to `.mtsw` v2.0 in Settings). |
| **Undo** (`#undo`)                         | `Undo`                                                      | Disabled when the active tab's undo stack is empty | Reverts the last worksheet edit and focuses the restored active cell.                                                                       |
| **Redo** (`#redo`)                         | `Redo`                                                      | Disabled when the active tab's redo stack is empty | Re-applies the last undone edit and focuses the restored active cell.                                                                       |

### Bottom Status Bar (`<footer>`)

| Control                             | Element                                                                                                       | Behavior                                                                                                                                                                                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Status message** (`#state`)       | Checkmark (`✓`) or alert (`!`) icon + status text                                                             | Reports lifecycle state (`Ready`, `Ready · Stored results`, `Running all cells…`, `Running <id>…`, `Completed · N cells`, `Stopped`, `Saved <name>`, `Exporting…`, `Exported HTML`, `Export cancelled`, or red error messages). Full text is also available on hover. |
| **Active cell** (`#selection`)      | `Active cell  ·  <id>` or `No selection`                                                                      | Shows the ID of the currently selected cell.                                                                                                                                                                                                                          |
| **Result precision** (`#precision`) | Dropdown: `5 significant digits` (default), `8 significant digits`, `12 significant digits`, `Full precision` | Changes how finite numeric results are displayed in the worksheet without re-running cells. Stored in `localStorage`.                                                                                                                                                 |
| **Keypad angle units** (`#angle`)   | Dropdown: `Radians` (default), `Degrees` (tooltip: `Applies to keypad trigonometry`)                          | Controls whether clicking `sin`, `cos`, or `tan` on the **Keypad** inserts radian examples or explicit degree units (`30 deg`). Stored in `localStorage`.                                                                                                             |

---

## 4. Keyboard Shortcuts Reference

A browser or operating system may reserve shortcuts such as `Ctrl/⌘+W` to close the entire page. Use the worksheet tab’s **×** to close just that workbook. For other commands, use the corresponding toolbar or **File** menu control.

Global workbook shortcuts are disabled while a modal dialog is open, during IME text composition, or when `Alt` is held.

### Workbook & Execution Shortcuts

| Action                                   | Windows / Linux            | macOS                | Notes                                                                                                          |
| ---------------------------------------- | -------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------- |
| New workbook tab                         | `Ctrl+N`                   | `⌘+N`                | Opens a blank `Untitled N` tab.                                                                                |
| Open workbook                            | `Ctrl+O`                   | `⌘+O`                | Opens the native file dialog.                                                                                  |
| Save workbook                            | `Ctrl+S`                   | `⌘+S`                | Saves to current file or opens Save dialog.                                                                    |
| Save as… (copy)                          | `Ctrl+Shift+S`             | `⌘+Shift+S`          | Copies in the current format. Use **Save options** to convert.                                                 |
| Close active tab                         | `Ctrl+W`                   | `⌘+W`                | Prompts if the tab has unsaved changes.                                                                        |
| Toggle Notebook / Source                 | `Ctrl+E`                   | `⌘+E`                | Select a cell first.                                                                                           |
| Find workbook cells                      | `Ctrl+P`                   | `⌘+P`                | Open Navigator and focus its search field.                                                                     |
| Run active cell (+ prerequisites)        | `Ctrl+Enter`               | `⌘+Enter`            | Runs selected cell and its transitive dependencies.                                                            |
| Run all cells                            | `Ctrl+Shift+Enter`         | `⌘+Shift+Enter`      | Runs the entire workbook in dependency order.                                                                  |
| Undo worksheet edit                      | `Ctrl+Z`                   | `⌘+Z`                | Notebook and Source share one worksheet history. Native inputs and dropdowns keep their own editing shortcuts. |
| Redo worksheet edit                      | `Ctrl+Shift+Z` or `Ctrl+Y` | `⌘+Shift+Z` or `⌘+Y` | Same scope as Undo.                                                                                            |
| Dismiss dialog / close drawer / stop run | `Escape`                   | `Escape`             | Dismiss a dialog or the compact Library first. Outside Navigator, Escape can stop a running calculation.       |

### Panel, Dialog & Native Editing Shortcuts

| Context                                              | Shortcut                                                      | Action                                                                               |
| ---------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **Source**                                           | `Ctrl+Space`                                                  | Suggest direct inputs, functions, constants or units for the current expression.     |
| **Source**                                           | `Ctrl+F` / `Ctrl+H`                                           | Find / replace text within this cell.                                                |
| **Source**                                           | `F1`                                                          | Open the editor command palette.                                                     |
| **Source**                                           | `Tab` / `F6`                                                  | Indent in the editor / move focus to **Find** in the Source toolbar.                 |
| **Navigator** search                                 | `Enter` / `↓` / `↑`                                           | Jump to the first match / focus the first or last match.                             |
| **Navigator** results                                | `↑` / `↓`, `Home` / `End`, `Enter`                            | Move between matches, go to either end, or open the focused cell.                    |
| **Navigator**                                        | `Escape`                                                      | Clear the query. With an empty query, close the panel.                               |
| **Search library** input                             | `Enter`                                                       | Moves focus to the Library **Insert** button (when a preview entry is shown).        |
| **Library** item list                                | Double-click item                                             | Immediately inserts the entry into the active cell expression.                       |
| **Convert** value input (`#convert-value`)           | `Enter`                                                       | Moves focus to the converter's **Insert** button (when a valid conversion is ready). |
| Modal dialogs with **Apply**                         | `Enter`                                                       | Submits the form and closes the dialog (or shows an inline validation error).        |
| Text inputs & cell editors (via Electron `editMenu`) | `Ctrl+X` / `C` / `V` / `A` (`⌘+X` / `C` / `V` / `A` on macOS) | Native Cut, Copy, Paste, and Select All.                                             |

---

## 5. Working with Cells

### Supported Cell Types

Both workbook versions support the following six cell types.

| Type                | Evaluation Behavior                                                                                                              | Displayed result                                                                                            | HTML Export Appearance                                                              |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| **`code`**          | Evaluated as a MathTS expression in the scope of its direct `dependsOn` cells.                                                   | Formatted result (numbers respect **Result precision**; click to inspect/copy full value).                  | Source code block + output (or error) box.                                          |
| **`test`**          | Evaluated as a MathTS boolean assertion in the scope of its direct `dependsOn` cells. Non-boolean results produce an error.      | `✓ Passed` (green) for `true`, `Failed` (red) for `false`, or `Error · …` (red). Clickable to inspect/copy. | YAML uses ✓ or ✗ for Boolean outputs. Stored errors alone and all MDZ tests show ○. |
| **`data`**          | Parsed safely as YAML (a superset of JSON—supports arrays, objects, numbers, strings).                                           | Formatted parsed value; available as a variable to downstream cells.                                        | Formatted data block.                                                               |
| **`equation`**      | Display-only MathTS formula; **not evaluated** during runs.                                                                      | **`Preview equation`** button whenever content is non-empty (renders via SciEngJS).                         | Centered native MathML (`<math>`).                                                  |
| **`markdown`**      | Display-only Markdown prose; **not evaluated** during runs.                                                                      | `—` (muted, disabled).                                                                                      | Rendered HTML prose.                                                                |
| **`visualization`** | Display-only YAML chart specification (`type`: `line` / `scatter` / `bar`, `title`, `x: { label, data }`, `y: { label, data }`). | `—` (muted, disabled).                                                                                      | Inline SVG chart resolved from referenced cell outputs or inline arrays.            |

Version 2.0 YAML adds three cell types. **Tensor** evaluates tensor expressions, including Einstein summation. **Import** and **Export** validate descriptions of data sources and artifacts. Running these cells does not read or write files. Use the **Export** menu for file operations.

> **Example `visualization` cell content:**
>
> ```yaml
> type: line
> title: 'Vacuum: frequency vs wavelength (ν = c/λ)'
> x: { label: 'wavelength λ (m)', data: lambdas }
> y: { label: 'frequency ν (Hz)', data: nus }
> ```

### Notebook

A row shows its position (`In [1]`, `In [2]`, …), cell ID, expression and result. The `:=` and `=` marks are part of the layout. For example, the first row binds `n` to `10`. Enter just `10` in its expression field. **Uses** lists the declared inputs.

Click an expression to edit the source. Visible formulas can show an offline [equation preview](#7-equation-preview-sciengjs). Markdown notes support headings, bullets, bold and inline code. HTML, links and images remain inert text. Notes over 8,192 characters stay in plain text.

### Source

Select a cell and choose **Source**. The FourJS UI 0.4.0 editor (`@danielsimonjr/fourjs-ui/editor`) edits that cell's content. Use the arrow buttons for the previous or next cell and the cell ID for **Cell settings**. Below the editor, check the declared inputs, cursor line and column, preview and result. Switching views preserves the selection and shares the same worksheet history. Use **Cell settings** to change the ID, type or dependencies. Source does not expose the full workbook YAML.

- **Suggest** (`Ctrl+Space`) offers MathTS catalog functions, constants and direct cell inputs with valid identifier names. A direct input takes precedence over a catalog entry with the same name. Completing a function adds parentheses if needed. For a runnable example with sample arguments, use the Library.
- **Units** appear after a number and a space. Try typing `12 m/s to` followed by a space, then request suggestions. For a recognized source unit, the suggested target units after `to` or `in` are limited to the same dimension, such as `km/h`.
- **Hover** over a known name or unit in an expression to see local help. Suggestions and hover skip strings and comments. Neither changes dependencies or runs cells.
- **Find** and **Replace** search the selected cell. **Navigator** searches the workbook. Open the **Command palette** with F1 to run a cell, run all, save, add a cell, toggle the graph or return to Notebook. Undo and Redo share the workbook history.
- Run errors can mark the first line of a cell. This marker identifies the affected cell and may not pinpoint the failing token.
- **Cut** and **Copy** use the system clipboard. When you choose **Paste** in the Source menu, Workbench focuses the editor and prompts you to press Ctrl+V or ⌘V. The renderer has no permission to read the clipboard on its own.

### Navigator

Choose **Toggle navigator** or press `Ctrl/⌘+P`. **Outline** follows worksheet order. Search matches literal text in IDs, types, content and diagnostics without regard to case. A query like `#3` selects by row number. Press `Enter` to jump to the first match in the current view.

**Problems** lists missing inputs, evaluation errors and failed assertions. Its count covers the whole sheet even during a search. Editing a cell clears obsolete verdicts. Stored MDZ tests remain **Not run** until you explicitly run them.

Under the selected ID, choose a **Depends on** link to visit a direct input or a **Used by** link to visit a direct dependent. Following links leaves the calculation state unchanged.

### Creating, Selecting, Reordering & Deleting Cells

- **Add a cell:** Click **Add cell** in the worksheet toolbar (or **Add your first cell** on an empty worksheet) and choose one of the cell types available for the workbook version. Workbench assigns the lowest unused `cellN` ID (`cell1`, `cell2`, …), appends the row to the bottom, selects it, and focuses its editor.
  - _Tip:_ Inserting from the Library, Keypad, or Converter while a worksheet has `0` cells automatically creates `cell1` (`code`) first.
- **Select a cell.** Click its row in Notebook, use the Source arrows or jump from Navigator. The active row is highlighted and the footer shows `Active cell · <id>`.
- **Configure, rename, reorder or delete a cell.** Choose the cell ID in either view or the `…` button in Notebook to open **Cell settings**.
  - **Cell ID:** Must start with a letter or underscore and contain only letters, digits, or underscores (`/^[A-Za-z_][A-Za-z_0-9]*$/`). Must be unique across the workbook. You cannot rename a cell while another cell lists it in `Depends on` (remove that dependency first). Renaming does **not** rewrite expression text in other cells.
  - **Cell type:** Choose among the six standard types or, in v2.0 YAML, `tensor`, `import` and `export`.
  - **Depends on:** Comma-separated list of upstream cell IDs (for example, `eps0, mu0`). Every listed ID must exist and cannot introduce a self-reference or cycle.
  - **Move up / Move down:** Reorders the cell by one row (**Move up** is disabled on the first row; **Move down** is disabled on the last row). _Drag-and-drop reordering is not used._
  - **Delete cell:** Removes the cell permanently (undoable via `Ctrl/⌘+Z`). Refused if another cell depends on it (`“<other>” depends on “<id>”. Remove that dependency first.`).
  - **Preview equation:** Shown for non-empty `equation`, `code`, and `test` cells.

### Dependencies & Stale-Cell Propagation

- **Explicit inputs.** List every cell ID used in an expression under **Depends on**. For example, `root` can use `sqrt(sum)` with `sum` as its only input. To use `sqrt(sum) + n`, enter `sum, n`. The calculation already visits `n` through `sum`, but only direct inputs are in scope. Typing a name or accepting a completion leaves this list unchanged.
- **Automatic invalidation:** Editing a cell's expression or changing its settings (`Cell ID`, `Cell type`, or `Depends on`) immediately marks that cell **and all of its transitive dependents** (including both branches of diamond dependency graphs) as **Stale** and clears their cached outputs.
- **Visual stale state:** Stale cells display muted **`Stale`** in the result area (except `markdown`/`visualization`, which show `—`, and non-empty `equation` cells without errors, which keep **`Preview equation`**).
- **Partial-run invalidation:** When you run a single cell (**Run cell**), if any computed cell's status or value changes compared to its previous stored result, downstream dependents that were not part of that partial run are automatically marked **`Stale`** and stripped of their outdated outputs.
- **Edits during execution:** If you edit the sheet while a calculation is in flight, Workbench discards the stale worker reply when it returns and displays **`Edited during run · Run again for current results`**.

---

## 6. Running Cells & Workbooks

For an MDZ workbook, **Run cell** and **Run all** ask for confirmation every time. Inspect the selected cell and its prerequisites before choosing **Run once**. For a full run, review all cells. Choose **Cancel** to continue reading or editing without running anything.

### Running & Stopping

- **Run all** (`Ctrl+Shift+Enter` / `⌘+Shift+Enter`): Evaluates every cell in topological dependency order. Execution is **continue-on-error**—an error or failed test in one cell is recorded without aborting unrelated cells.
  - When all cells succeed/pass, the status bar reports **`Completed · <N> cells`**.
  - If any cell errors or any `test` cell fails, the status bar highlights in red: **`Check failed tests and cell errors`**.
- **Run cell** (`Ctrl+Enter` / `⌘+Enter`, or the teal **Run** key on the Scientific Keypad): Evaluates the currently selected cell **along with all of its transitive prerequisite cells** in dependency order.
- **Stop** (red **Stop** button replacing **Run cell** during execution, or press `Escape` outside Navigator when no dialog or compact library drawer is open): Immediately cancels the active run, terminates the worker thread, and sets the status bar to **`Stopped`**.
- If you decline **Run once** for an MDZ workbook, the status reads **`Run cancelled`**. A late reply from an earlier run cannot replace **`Stopped`** or change the status of a newer run.

> Workbench exposes **Run all**, **Run cell**, and **Stop**—there is no separate "Run Stale" or "Run From Here" command.

### Reading, Formatting & Inspecting Results

| Result Display                                           | Styling          | Clickable?    | Meaning                                                                                                                                  |
| -------------------------------------------------------- | ---------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `<value>` (e.g., `7.4162`, `1024 B`, `[[1, 3], [2, 4]]`) | Purple monospace | Yes           | Computed output. Finite numbers are rounded to the active **Result precision** (`5`, `8`, `12` significant digits, or `Full precision`). |
| `Not run`                                                | Muted gray       | No (disabled) | The test has no result to display. Reopened MDZ workbooks suppress stored test verdicts.                                                 |
| `✓ Passed`                                               | Bold green       | Yes           | `test` cell evaluated to `true`.                                                                                                         |
| `Failed`                                                 | Red              | Yes           | `test` cell evaluated to `false`.                                                                                                        |
| `Error · <message>`                                      | Red              | Yes           | Parse, syntax, dependency, or runtime error in this cell.                                                                                |
| `Stale`                                                  | Muted gray       | No (disabled) | Cell or an upstream dependency changed since the last run.                                                                               |
| `—`                                                      | Muted gray       | No (disabled) | Cell has not been run yet, or is a display-only `markdown` / `visualization` cell.                                                       |
| `Preview equation`                                       | Purple monospace | Yes           | Non-empty `equation` cell (opens the SciEngJS **Equation preview** dialog).                                                              |

Clicking any enabled result button (other than `Preview equation`) opens the **`<cellId> · Result`** dialog showing the **full unrounded value or formatted output** and a **Copy result** button (copies to clipboard and displays `Copied`).

### Worker Lifecycle & Safety Limits

Calculations never run on the UI thread:

- **Desktop** uses a Node.js worker with a **512 MiB** V8 old-generation heap limit. The **browser** manages its own worker memory. A large calculation can exhaust memory earlier on a mobile device.
- **Incremental execution** can reuse unchanged calculations within a workbook. Sessions are separate across workbooks. Stopping a worker clears its cache. See [browser worker behavior](web/RUNTIME.md) for backend availability and fallback.
- **Timeout:** Each run is capped at **30 seconds** (`The calculation timed out.`).
- **Concurrency:** At most **2 runs** can execute simultaneously across tabs in one window (`Wait for a running calculation to finish.`).
- **Payload limit:** Serialized run results cannot exceed **4 MiB** (`Results exceed 4 MiB. Run a smaller selection.`).
- **Stored results** retain numbers (including `NaN`, `Infinity` and `-Infinity`), strings, Booleans, `null`, plain objects and arrays. If two rows reference the same data, Workbench saves separate copies. It stores cyclic results and special MathTS objects such as units or fractions as display text.

---

## 7. Equation Preview (SciEngJS)

Workbench uses **SciEngJS** (`@danielsimonjr/sciengjs`) to typeset visible, non-empty `equation`, `code` and `test` expressions locally in Notebook and Source. The preview is a picture of the expression. Only a run computes a new result. Unsupported, incomplete or oversized expressions keep their source text.

### Open a Larger Preview

- **For `equation` cells:** Click **`Preview equation`** in the result area (available whenever the cell has non-empty text and no error).
- **For `code`, `test`, or `equation` cells:** Open **Cell settings** (click the cell name or `…`) and click **`Preview equation`** at the bottom of the dialog (shown whenever the cell has non-empty content).

### How Rendering Works

1. The **Equation preview** dialog opens immediately, showing the raw expression and the status **`Rendering equation locally…`**.
2. On desktop, the main process reuses a dedicated `worker_threads` worker (`preview-worker.mts`, **384 MiB** heap limit) and a local cache. Calculation workers run separately.
3. The worker parses the expression with `@danielsimonjr/mathts-functions` (`parse`), converts the AST to MathML via `@danielsimonjr/mathts-expression` (`mathMLDocument`), and passes the MathML to SciEngJS. Desktop renders a 2× PNG directly. In the web app the browser converts the sanitized SVG image to a 2× PNG.
4. Once complete, the PNG replaces the status text inside the dialog.

### Limits & Error Handling

- **Expression length:** Non-empty and at most **2,048 characters** (`Enter a MathTS expression of up to 2,048 characters to preview.`).
- **One preview at a time.** A dialog request goes ahead of waiting inline previews once the current render finishes. Closing the dialog hides it while a running request finishes or times out.
- **Desktop timeouts & size caps:** SciEngJS render timeout is **12 seconds** (outer worker timeout **30 seconds**); MathML source caps at `32,768` math chars / `65,536` bytes and `192 MiB` renderer memory; rendered PNGs must be `≤ 1 MiB` and `≤ 4,000,000` pixels (`Equation preview is too large. Try a shorter expression.`).
- **Fallback on error:** Syntax or rendering errors appear in red inside the preview dialog; the cell's expression text is never modified.

---

## 8. Scientific Tools: Library, Keypad & Unit Converter

The Library, Keypad and converter work in both Notebook and Source. **Insert** replaces the current selection or inserts at the caret and returns focus to the active cell. The tools remain available when you switch tabs.

### Library Sidebar (`#library`)

The Library is docked on the left on viewports wider than `1020 px` and acts as a slide-over drawer on compact windows (toggled via the book icon in the command bar).

- **Search (`Search library`):** Filters the active category in real time across group names, entry titles, example expressions, and descriptions.
  - Press **`Enter`** in the search box to jump focus straight to the **Insert** button.
  - If no entries match in the current tab, the list shows `No matching <category>.` along with shortcut buttons (**Search functions**, **Search constants**, **Search units**) for any other tab that does contain matches.
- **Categories & Contents:**
  - **Functions** (`ƒ(x)`, 34 reviewed examples in 7 collapsible groups):
    - _Arithmetic:_ `abs(x)`, `ceil(x)`, `floor(x)`, `round(x)`, `sqrt(x)`
    - _Trigonometry:_ `sin(x)`, `cos(x)`, `tan(x)`
    - _Statistics:_ `mean(A)`, `median(A)`, `std(A)`, `variance(A)`, `sum(A)`, `prod(A)`
    - _Powers and logs:_ `cbrt(x)`, `nthRoot(x, n)`, `exp(x)`, `log(x)`, `log10(x)`, `log2(x)`
    - _Integers:_ `factorial(n)`, `combinations(n, k)`, `permutations(n, k)`, `gcd(x, y)`, `lcm(x, y)`, `mod(x, y)`
    - _Vectors and matrices:_ `det(A)`, `dot(a, b)`, `norm(a)`, `transpose(A)`
    - _Complex numbers:_ `complex(a, b)`, `conj(z)`, `re(z)`, `im(z)`
  - **Constants** (`Ω`, 20 constants in 3 groups):
    - _Mathematics:_ `pi`, `e`, `i`, `tau`, `phi`, `SQRT2`, `LN2`
    - _Physics:_ `gravity`, `speedOfLight`, `planckConstant`, `reducedPlanckConstant`, `gravitationConstant`, `electricConstant`, `magneticConstant`, `elementaryCharge`, `electronMass`, `protonMass`
    - _Thermodynamics:_ `avogadro`, `boltzmann`, `gasConstant`
  - **Units** (`↔`, 83 units across 15 dimension groups):
    - _Information_ (`bit`, `B`, `kB`, `MB`, `GB`, `TB`, `PB`, `KiB`, `MiB`, `GiB`, `TiB`, `PiB`), _Length_, _Mass_, _Time_, _Temperature_, _Angle_, _Speed_, _Acceleration_, _Area_, _Volume_, _Pressure_, _Energy_, _Power_, _Force_, and _Frequency_.
- **Collapsible groups:** The first two groups (plus whichever group contains the selected entry) open by default; typing a search query expands all matching groups automatically.
- **Insertion Preview & Smart Argument Selection:** Selecting an item updates the bottom preview card with its title, description, and runnable example (functions also show `→ <expected answer>`). Clicking **Insert** (or double-clicking the list item) inserts the literal example and selects:
  - the **first argument** of a function call (keeping `[...]` vector/matrix literals intact), or
  - the leading **`1`** of a unit entry (`1 KiB`), so you can immediately type your value over it.
  - _Note:_ Library entries always insert their displayed preview literally; **Keypad angle units** only affects the Keypad's `sin`, `cos`, and `tan` buttons.

### Scientific Keypad (`#keypad`)

The **Keypad** starts collapsed below the worksheet. Click the **Keypad** header (`#keypad-toggle`) to expand or collapse it. Workbench remembers the choice locally.

| Row       | Keys (Label → Inserted Syntax)                                                                                                                                                                                          |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Row 1** | `sin` (`sin(pi / 2)` or `sin(30 deg)`), `cos` (`cos(0)` or `cos(30 deg)`), `tan` (`tan(0)` or `tan(30 deg)`), `log` (`log10(100)`), `ln` (`log(2)`), `sqrt` (`sqrt(9)`), `x²` (`^2`), `x³` (`^3`), `xʸ` (`^`), `(`, `)` |
| **Row 2** | `abs` (`abs(-12)`), `ceil` (`ceil(3.2)`), `floor` (`floor(3.8)`), `round` (`round(3.6)`), `exp` (`exp(1)`), `π` (`pi`), `e` (`e`), `deg` (` deg`), `rad` (` rad`), `7`, `8`, `9`                                        |
| **Row 3** | `n!` (`factorial(5)`), `C(n,k)` (`combinations(5, 2)`), `P(n,k)` (`permutations(5, 2)`), `\|x\|` (`abs(-12)`), `%`, `÷` (`/`), `×` (`*`), `−` (`-`), `+` (`+`), `4`, `5`, `6`                                           |
| **Row 4** | `!`, `==` (`==`), `≠` (`!=`), `<` (`<`), `≤` (`<=`), `>` (`>`), `≥` (`>=`), `,` (`, `), `.`, `1`, `2`, `3`, `0`, **`Run`** (executes active cell)                                                                       |

- **Angle mode:** When **Keypad angle units** (in the footer or **Settings**) is set to **Degrees**, `sin`, `cos`, and `tan` insert `sin(30 deg)`, `cos(30 deg)`, and `tan(30 deg)` with `30` selected. Existing expressions in the worksheet are never altered when you change angle mode.
- **No `=` key:** Standalone assignment (`=`) is blocked in workbook expressions; use `==` for equality comparisons in `test` cells.

### Inline Unit Converter (`#convert`)

Located along the bottom of the main workspace (above the footer), **Convert** lets you test and insert unit conversions on the fly:

1. Enter a signed decimal or scientific-notation value (up to 48 characters; default **`1`**).
2. Choose a **From unit** (default **`KiB`**) from 83 units grouped into 15 dimensions.
3. The **To unit** dropdown (default **`B`**) automatically restricts itself to units compatible with the chosen dimension. Click the **Swap units** (`⇄`) button between the two selectors to invert the conversion.
4. The live result computes via `@danielsimonjr/mathts-core` (`Unit`) in the main process and formats up to 12 significant digits (switching to scientific notation for magnitudes `≥ 1e12` or `0 < |x| < 1e-6`; hover over the output to see the full unformatted value).
5. Click **Insert** (or press **`Enter`** in the value field to focus **Insert**) to insert an editable conversion expression such as `1 KiB to B` into the active cell.

---

## 9. Opening and Saving Workbooks

### Opening a workbook

Use **Open** (`Ctrl/⌘+O`) to choose a regular `.mtsw` or `.mdz` file. The desktop app rejects symbolic links and directories. It checks UTF-8 source, cell IDs and dependencies, and limits decoded source to **4 MiB**.

- **YAML (`.mtsw`)** keeps your workbook in a text file for source review and Git diffs. The parser defaults to version 1.0 if you omit `version`. Use `version: '1.0'` with quotes for compatibility with both formats. YAML also supports `version: '2.0'`.
- **MDZ (`.mdz`)** is the default for new version 1 tabs. It stores the editable YAML and a static preview. Workbench checks the MathTS workbook v1 profile, file structure, digests and preview. A generic ZIP or a renamed YAML file will fail these checks.

Opening a file does not run any cells. An MDZ tab displays **MDZ · Stored values may be stale** and suppresses stored test verdicts. Integrity checks cannot identify the author. Review the source before running it, including after conversion to YAML.

### Browser file handling

- **Open** uses the browser's local file chooser. Use a UTF-8 workbook with unique mapping keys and no YAML aliases. The web app accepts up to **4 MiB** of source, including source inside an MDZ archive. The archive itself can be up to **32 MiB**.
- **Saved** means the browser gave Workbench write access and the write finished. Workbench keeps the file handle for this session. The browser may ask for permission before writing. If another app changed the file or permission is denied, use **Save as** and choose a fresh filename. Workbench rejects an existing nonempty destination for **Save as**.
- **Download requested** means the browser handles the save as a new copy. The original stays unchanged. Workbench keeps the unsaved marker because it cannot tell whether your browser completed the download. When closing the workbook tab, verify the file in your downloads before choosing **I have the copy · Close workbook**. If it is missing, choose **Keep editing** and save again. Reopen the newest copy next time. Repeated saves may add a number to the filename.
- On a phone, choose **File → Save workbook** or **File → Save as…**. The installed web app uses the same browser file permissions. Closing the page ends the editing session.

### Saving & Save As

- **Save** (`Ctrl/⌘+S`) keeps the current format. For a new v1 tab it suggests an MDZ filename. To start new desktop tabs in YAML, set `MATHTS_WORKBOOK_DEFAULT_FORMAT=mtsw` before launching Workbench. Remove the setting and restart to switch back. Saving unchanged content preserves the original bytes.
- **Save as** (`Ctrl/⌘+Shift+S`) saves a copy in the current format. To convert a v1.0 workbook, use the arrow beside **Save** and choose **Save as MDZ (.mdz)…** or **Save as YAML (.mtsw)…**. Version 2.0 workbooks can only be saved as YAML.
- Choose a new filename. After **Save as** writes a linked file, the tab follows the new file and the original stays untouched. If saving fails, the tab retains the previous file and your edits.

Workbench saves the state of the tab when you click **Save**. You can keep editing. If the **•** remains after the save, save again to include those later edits.

When a calculation returns a typed numeric vector, Workbench saves its elements as a YAML sequence. For example, a vector of three numbers reopens as a list such as `[1, 2, 3]`.

Each desktop window has one file worker. Opening a workbook, saving and writing temporary workbooks for PDF or Lean export use it. If you see **`Wait for the current file operation to finish.`**, wait and retry the command. **Stop** cancels a calculation only.

### Recovery and sharing

Use **Save as YAML (.mtsw)…** to recover the current editable source, including unsaved edits. To recover the exact bytes stored on disk, use the [workbook CLI](../workbook/README.md) and choose a fresh output path. These commands inspect and extract the archive without running any cells.

```sh
mtsw describe study.mdz --preview
mtsw extract study.mdz -o recovered.mtsw
```

If verification fails, keep the damaged file and restore a known good copy. Renaming a ZIP archive to `.mtsw` cannot recover its contents.

The archive may include private comments, metadata, errors and cached outputs that the preview omits. Use `mtsw pack recovered.mtsw --redact -o shared.mdz` to omit those fields. Review all cell contents and dependencies before sharing, including code comments and embedded data.

### Desktop YAML normalization confirmation

If an edit would overwrite a noncanonical `.mtsw` original, rewriting its YAML can lose comments, custom fields or formatting.

Before rewriting that original, Workbench asks for confirmation.

> **Rewrite `<filename>` as normalized YAML?**
> _Comments, custom fields and formatting may be lost. Choose Cancel and use Save as to keep the original._
> Buttons: **Cancel** (default) | **Overwrite original**

- Choose **Cancel** to leave the original file untouched, then use **Save as…** (`Ctrl/⌘+Shift+S`) to write a normalized copy to a new filename.
- Choose **Overwrite original** to replace the file with normalized YAML. Subsequent saves to that file will no longer show the prompt.

### `.mtsw` File Format Overview

A typical `.mtsw` file contains the following sections. Only `cells` is required.

```yaml
version: '1.0'
metadata:
  title: Deriving the Speed of Light in a Vacuum
  author: MathTS Workbook
  description: Optional summary
  tags:
    - physics
runtime:
  engine: mathts
  execution: reactive
cells:
  - markdown: '# Overview'
    id: intro
  - equation: c = 1 / sqrt(epsilon_0 * mu_0)
    id: maxwellEq
  - code: '8.8541878128e-12'
    id: eps0
  - code: '1.25663706212e-6'
    id: mu0
  - code: 1 / sqrt(eps0 * mu0)
    id: cMaxwell
    depends_on:
      - eps0
      - mu0
  - code: '299792458'
    id: cDefined
  - test: abs(cMaxwell - cDefined) / cDefined < 1e-6
    id: checkMaxwell
    depends_on:
      - cMaxwell
      - cDefined
```

See [`examples/lightspeed.mtsw`](../examples/lightspeed.mtsw) in the repository for a full example combining Markdown, equations, code, data arrays, a line chart visualization, and self-verifying test assertions.

---

## 10. Multi-Format Export, 3D Scenes & Structured Import

Click **Export** in the top command bar for an offline HTML report. The chevron beside **Export** opens **Export & I/O formats**. On a phone, use **File → Export and import…**.

- **Document formats:** Static HTML (`.html`), standalone LaTeX (`.tex`), LaTeX `\input` fragment (`.tex`), PDF (browser printing or desktop LaTeX), Jupyter Notebook (`.ipynb`, nbformat 4.5), JSON execution/status report (`.json`), and Lean 4 identity preview (`.lean`).
- **Dependency graph formats** include Graphviz DOT (`.dot`) and Mermaid (`.mmd`).
- **3D scientific scene formats (FourJS):** Diffable glTF 2.0 JSON (`.gltf`), compact binary GLB (`.glb`), OpenUSD ASCII (`.usda`), and projected vector `.svg`.
- **Structured import:** Choose **Import structured JSON / YAML workbook…** to open a structured `mtsw import` document directly into a new tab.

### Print or export in the web app

Choose **Print / Save as PDF** to print the report. Select **Save as PDF** in your browser or system print dialog if available. Desktop PDF export uses a local LaTeX installation, so the layout may differ.

The web app downloads other reports as files. **Lean 4** generates unchecked proposals from supported standalone equalities in equation and test cells. For example, try `x + 0 = x` in an equation cell. Check the generated file for skipped IDs and verify the proposals separately in Lean. The browser accepts up to 64 identities and 1 MiB of Lean output.

**Export never runs cells.** Reports use your current edits and stored results. Run a reviewed workbook first if you need fresh results. Use the desktop app for standalone scientific diagrams.

### What the 3D View exports

Choose **Graph** and open **3D View** to orbit, pan or zoom around a sample surface. The surface is independent of the selected worksheet cell. SVG, glTF, GLB and USDA exports use this sample. In **Graph**, **.svg** saves the displayed dependency diagram and **.dot** saves its Graphviz source. The **Output** tab disables both buttons. It follows your selected cell. After editing a calculation, run it again to refresh stale results.

On machines without WebGPU or WebGL2, the sample surface uses SVG so the color scale and guide lines remain visible. Double-click to reset the camera. Switching to another visualization tab and back retains the view. The projected SVG uses the active camera. glTF and GLB include the camera position and rotation. USDA stores geometry and colors only.

### How desktop workbook export works

1. Workbench validates a snapshot of the active tab's **current in-memory state—including unsaved edits**.
2. A native save dialog opens with the appropriate extension filter.
3. Static HTML, LaTeX, Jupyter, JSON, DOT, and Mermaid exports execute directly in-process with atomic file writes; PDF and Lean exports invoke the isolated workbook CLI subprocess (`ELECTRON_RUN_AS_NODE=1`) with a 30-second timeout and path-sanitized errors.
4. **Export never runs cells.** Run a reviewed workbook first to refresh values and chart series. For MDZ, every desktop report warns about stored values and leaves test badges neutral, even after a run in the editor.

### What Is Included in the Exported HTML

- **Document header:** Escaped `title`, `author`, `description`, and `tags` pills.
- **`markdown` cells:** Rendered to formatted HTML prose.
- **`equation` cells:** Parsed into native **MathML** (`<math>`).
- **`code` cells:** Source code block plus stored output (or red error box).
- **`test` cells** include text for screen readers. A stored YAML Boolean produces **Passed** or **Failed**. A stored error can display **Error**. Static MDZ exports suppress stored verdicts and show **Not run**.
- **`data` cells:** Formatted output (or error) block.
- **`visualization` cells:** Pre-rendered inline **SVG** charts (`line`, `scatter`, or `bar`) resolved from referenced cell outputs or inline arrays. Open **Data for …** with Enter or Space to read the plotted values in a table with axis headers. If a referenced cell has no cached output, the chart shows a diagnostic note naming the unresolved cell IDs (re-run the workbook before exporting to fix it).

---

## 11. Settings, Undo & Redo

### Settings Dialog & Local Preferences

Click the **Settings** gear icon (`#settings`) in the top command bar to adjust:

- **Result precision** offers `5 significant digits` (default), `8 significant digits`, `12 significant digits`, or `Full precision`. It rounds numbers and live numeric quantities for display. The inspector and saved outputs keep the full value. A unit saved as text displays literally until you run the cell again.
- **Keypad angles:** `Radians` (default) or `Degrees`. Controls only the explicit angle units inserted by Keypad trigonometric buttons (`sin`, `cos`, `tan`); existing expressions retain their units.
- **Execution backend & timing (§15.2)** lets you choose `JS (f64)`, `WASM` or `WebGPU (f32)`, view diagnostics and turn on **Cell timing**. The calculation backend is independent of the 3D viewport renderer. After a run, check the active backend and any reason for fallback. Selecting a preference alone does not confirm hardware availability.
- **Upgrade workbook to .mtsw v2.0** enables `tensor`, `import` and `export` cells in a v1.0 YAML tab. This action is hidden for MDZ archives. First choose **Save options → Save as YAML (.mtsw)…**, then open **Settings** in the v1.0 YAML copy and upgrade it. The original MDZ file stays intact.

Workbench stores precision, angle, execution backend and timing preferences locally. Precision and angle are also available in the bottom status bar. The schema version belongs to the workbook.

### Undo & Redo

- **Per-tab history:** Each open tab maintains its own undo and redo stacks with up to **100 undo frames**.
- **What is recorded:**
  - Expression text edits (consecutive edits inside the same cell coalesce into a single undo step until you leave the editor, edit another cell, rename the workbook, run, or save).
  - Adding, deleting, and reordering (**Move up** / **Move down**) cells.
  - Modifying cell settings (**Cell ID**, **Cell type**, **Depends on**).
  - Renaming the workbook title or upgrading a YAML workbook to v2.0.
- **State restored:** Each undo/redo step restores the full workbook snapshot, selected cell, stale markers, and stored results map from that point in time. Making any new edit clears the redo stack.
- **Controls:** **Undo** (`#undo`) and **Redo** (`#redo`) buttons in the worksheet toolbar, or `Ctrl/⌘+Z`, `Ctrl/⌘+Shift+Z`, and `Ctrl/⌘+Y`.

---

## 12. Troubleshooting & Error States

To investigate a failure, start with **Navigator → Problems**. Select a cell to inspect it. Check these other areas for details.

1. **Status bar (red alert) + `Could not finish` dialog:** Host, file I/O, export, worker, or command errors.
2. **Cell result (`Error · <message>` in red):** Per-cell syntax, runtime, or assertion type errors (click the red result button to read or copy the full error text).
3. **Inline dialog alerts:** Validation errors inside **Cell settings** or **Equation preview** (leaves cell source untouched).
4. **Converter output (`Enter a number` / `Unavailable`):** Invalid numeric input or out-of-range unit conversion.

### Common Errors & Recovery

| Symptom / Error Message                                                                              | Cause                                                                                 | How to Resolve                                                                                                            |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `MathTS Workbench requires Electron…` on CLI launch                                                  | Electron is not installed in the environment.                                         | Install Electron (`npm install electron` or `bun install` in the monorepo; retry `bunx install-electron` if interrupted). |
| `Expected a .mtsw or .mdz file.`                                                                     | Wrong extension, directory or symbolic link.                                          | Open a regular `.mtsw` or `.mdz` file. Use `.html` for static reports.                                                    |
| `File exceeds the workbench limit of 4 MiB.` / `Workbook exceeds 4 MiB.`                             | File or serialized workbook is larger than 4 MiB.                                     | Reduce embedded data/outputs or split the workbook into smaller `.mtsw` files.                                            |
| Unsupported workbook version                                                                         | The file declares an incompatible version.                                            | Check that the schema is v1.0 or v2.0 for YAML, or v1.0 for MDZ.                                                          |
| `Dependency cycle: a → b → a` / `Dependency “…” would create a cycle.`                               | Two or more cells form a circular `dependsOn` reference.                              | Open **Cell settings** and remove the cyclic ID from **Depends on** (or edit the `.mtsw` file before opening).            |
| `“B” depends on “A”. Remove that dependency first.`                                                  | Attempted to rename or delete cell `A` while cell `B` lists `A` in `Depends on`.      | Open **Cell settings** for `B`, remove `A` from **Depends on**, then rename or delete `A`.                                |
| Workbook changed on disk                                                                             | Another tab or application changed the original file.                                 | Use `Ctrl/⌘+Shift+S` to keep your edits in a new file.                                                                    |
| `The target is already open in another tab.`                                                         | Another tab holds the selected destination.                                           | Choose an unused file name.                                                                                               |
| `The operation failed. Check the selected file and permissions.`                                     | Native filesystem or child-process error (raw paths are scrubbed for sandbox safety). | Verify the target directory exists, is writable, and is not locked by another process.                                    |
| `The file operation timed out.`                                                                      | Opening a file or preparing a snapshot took more than 30 seconds.                     | Retry the command. If it keeps timing out, reduce large data cells or cached results.                                     |
| `Wait for the current file operation to finish.`                                                     | An open, save or export is using the file worker.                                     | Let it finish, then retry. The command is not queued.                                                                     |
| `The calculation timed out.` / `The calculation worker stopped.`                                     | A run exceeded the **30-second** limit or exhausted the **512 MiB** worker heap.      | Simplify the expression or reduce input size; the terminated worker respawns automatically on your next run.              |
| `Wait for a running calculation to finish.`                                                          | Two tabs are already running calculations simultaneously.                             | Wait for one run to finish, or switch to a running tab and click **Stop** (`Escape`).                                     |
| `Results exceed 4 MiB. Run a smaller selection.`                                                     | Combined formatted outputs from a run exceed the 4 MiB IPC payload cap.               | Reduce large array/matrix outputs or use **Run cell** on a smaller selection.                                             |
| `Edited during run · Run again for current results`                                                  | You edited the active workbook while a calculation was in flight.                     | Click **Run cell** or **Run all** again once your edits are complete.                                                     |
| `test cell must evaluate to a boolean, got <type>`                                                   | A `test` cell returned a number/string/etc. instead of `true` or `false`.             | Use a comparison expression such as `sum == 55` or `abs(a - b) < 1e-6`.                                                   |
| `Enter a MathTS expression of up to 2,048 characters to preview.` / `Equation preview is too large…` | Preview expression is empty, > 2,048 characters, or renders > 1 MiB / > 4M pixels.    | Shorten the expression before clicking **Preview equation**.                                                              |
| `Wait for the current equation preview to finish.`                                                   | Another equation preview is already rendering.                                        | Wait for the worker to finish or time out (up to 30 s), even if you closed the dialog.                                    |
| Exported HTML chart says `chart data did not resolve`                                                | **Export** runs with `--no-run` and referenced data/code cells had no cached results. | Click **Run all** in Workbench first, then click **Export** again.                                                        |
| Converter shows `Enter a number` or `Unavailable`                                                    | Non-decimal input (e.g., `0x10`, `NaN`) or conversion overflow/underflow.             | Enter a finite decimal or scientific-notation number (e.g., `2.5e3`) within representable range.                          |

---

## 13. Related Documentation

- [Workbench README](./README.md) — Quick-start instructions, verification commands, and package overview.
- [MathTS Workbench Architecture Specification](../docs/Architecture/Workbook/MATHTS_WORKBENCH_SPECIFICATION.md) — YAML and MDZ formats, execution model, and architectural specification.
