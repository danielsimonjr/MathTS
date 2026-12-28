# MathTS Workbench User Guide

**MathTS Workbench** (`@danielsimonjr/mathts-workbench`) is the desktop editor and runner for MathTS scientific workbooks (`.mtsw`). It combines a multi-tab reactive worksheet, an isolated off-thread MathTS evaluator, local SciEngJS equation previews, a searchable function/constant/unit library, a scientific keypad, an inline unit converter, and offline static HTML export inside a sandboxed Electron window.

## Contents

1. [Getting Started & Window Layout](#1-getting-started--window-layout)
2. [Tabs & Multi-Workbook Workflow](#2-tabs--multi-workbook-workflow)
3. [Application Menus & Toolbar Reference](#3-application-menus--toolbar-reference)
4. [Keyboard Shortcuts Reference](#4-keyboard-shortcuts-reference)
5. [Working with Cells](#5-working-with-cells)
6. [Running Cells & Workbooks](#6-running-cells--workbooks)
7. [Equation Preview (SciEngJS)](#7-equation-preview-sciengjs)
8. [Scientific Tools: Library, Keypad & Unit Converter](#8-scientific-tools-library-keypad--unit-converter)
9. [Opening, Saving, Normalization Dialogs & `.mtsw` Files](#9-opening-saving-normalization-dialogs--mtsw-files)
10. [Exporting Static HTML](#10-exporting-static-html)
11. [Settings, Undo & Redo](#11-settings-undo--redo)
12. [Troubleshooting & Error States](#12-troubleshooting--error-states)
13. [Related Documentation](#13-related-documentation)

---

## 1. Getting Started & Window Layout

### Launching MathTS Workbench

MathTS Workbench requires **Node.js ≥ 22.12** and **Electron** (declared as an optional peer dependency).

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

> **Startup behavior & CLI arguments:** The `mathts-workbench` CLI forwards any extra command-line flags to the Electron executable, **but Workbench does not auto-open `.mtsw` file paths passed on the command line**. Every new window opens directly to the built-in **Getting started** workbook. Use **Open** (`Ctrl+O` / `⌘+O`) to open local `.mtsw` files.

If Electron is not installed when invoking `mathts-workbench`, the CLI exits with:

> `MathTS Workbench requires Electron. Install it (for example: npm install electron) and try again.`

### Default Startup Workbook (`Getting started`)

When the desktop window opens, it displays one tab titled **Getting started** with cell `sum` pre-selected and six pre-populated cells carrying stored results (opening a workbook never executes code automatically):

| #   | Cell ID   | Type   | Expression        | Depends on | Stored output                                                        |
| --- | --------- | ------ | ----------------- | ---------- | -------------------------------------------------------------------- |
| 1   | `n`       | `code` | `10`              | —          | `10`                                                                 |
| 2   | `sum`     | `code` | `n * (n + 1) / 2` | `n`        | `55`                                                                 |
| 3   | `root`    | `code` | `sqrt(sum)`       | `sum`      | `7.416198487095663` (shown as `7.4162` at default 5-digit precision) |
| 4   | `angle`   | `code` | `sin(30 deg)`     | —          | `0.5`                                                                |
| 5   | `storage` | `code` | `1 KiB to B`      | —          | `1024 B`                                                             |
| 6   | `check`   | `test` | `sum == 55`       | `sum`      | `✓ Passed` (`true`)                                                  |

The status bar initially reads **`Ready · Stored results`** and **`Active cell · sum`**.

### Window Dimensions & Security Posture

- **Initial size:** up to `1360 × 940` content pixels (clamped to the primary display's work area), minimum `820 × 620`.
- **Window title:** `<Workbook Title> — MathTS Workbench`, switching to `<Workbook Title> • MathTS Workbench` whenever the active tab has unsaved changes.
- **Sandboxed renderer:** The UI runs with `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`, and a strict Content Security Policy (`default-src 'none'`). External navigation, pop-up windows, and webviews are denied, and the renderer never sees raw local file paths—only opaque document tokens managed by the main process.

### Window Anatomy

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ [Σ MathTS Workbench] [📖*] [New] [Open] [Save|▾] [Export]  [▶ Run all] [▶ Run cell / ■ Stop] [⚙] │  ← Top Command Bar (#commands)
├────────────────────┬─────────────────────────────────────────────────────────┤
│ Library            │ [📄 Getting started ×] [+]                              │  ← Tab Strip (#tabs)
│ [🔍 Search library]├─────────────────────────────────────────────────────────┤
│ Functions|Const|Un │ Getting started   6 cells         [+ Add cell] [↶] [↷] │  ← Worksheet Toolbar (#toolbar)
│ ▾ ARITHMETIC       ├─────────────────────────────────────────────────────────┤
│   ƒ(x) abs(x)      │ # │ Cell        │ Expression             │ Result  │ …  │  ← Sticky Column Header
│   ƒ(x) sqrt(x)     │ 1 │ # n         │ 10                     │      10 │ …  │  ← Worksheet Canvas (.sheet)
│ ...                │ 2 │ Σ sum       │ n * (n + 1) / 2        │      55 │ …  │
│ ┌────────────────┐ │ ...                                                     │
│ │ sqrt(x)        │ ├─────────────────────────────────────────────────────────┤
│ │ Description    │ │ ⊞ Keypad                                              ⌃ │  ← Collapsible Keypad (#keypad)
│ │ sqrt(9) → 3    │ │ [sin][cos][tan]...[7][8][9] ... [0] [▶ Run]             │
│ │       [+Insert]│ ├─────────────────────────────────────────────────────────┤
│ └────────────────┘ │ ⇄ Convert [1    ] [KiB ▾] [⇄] [B ▾] → 1,024 B [+Insert] │  ← Unit Converter (#convert)
├────────────────────┴─────────────────────────────────────────────────────────┤
│ ✓ Ready · Stored results │ Active cell · sum   [5 significant digits ▾] [Radians ▾] │  ← Status Bar (<footer>)
└──────────────────────────────────────────────────────────────────────────────┘
  * [📖] Toggle library button appears only on compact windows (≤ 1020 px wide).
```

### Responsive Layout Breakpoints

- **Wide viewports (`> 1150 px`):** Full brand text (`Σ MathTS Workbench`), full text+icon buttons in the command bar, and a docked left **Library** sidebar (`256 px`–`340 px` wide).
- **Medium viewports (`≤ 1150 px`):** The `Workbench` word in the brand badge hides, command bar and cell columns tighten, and keypad rows expand to 100% width.
- **Compact viewports (`≤ 1020 px`):**
  - The **Library** sidebar switches to a slide-over drawer (`min(330px, 93vw)`), toggled by the **Toggle library** book button (`#library-toggle`) in the command bar.
  - Clicking outside the drawer, pressing `Escape`, or inserting an item automatically closes the drawer.
  - Text labels on **New**, **Open**, **Save**, and **Export** collapse to icon-only buttons (tooltips and `aria-label` attributes remain intact).
- **Short viewports (`≤ 790 px` height):** Padding and row/keypad heights compact vertically so more worksheet rows remain visible.

---

## 2. Tabs & Multi-Workbook Workflow

Each open workbook lives in its own tab in the **Tab Strip** (`#tabs`) with independent cell contents, selection, undo/redo history, execution state, stale markers, and file linkage.

### Creating, Opening & Switching Tabs

- **New blank tab:** Click **New** in the command bar, click the **`+`** (**New tab**) button at the right end of the tab strip, or press `Ctrl+N` (`⌘+N` on macOS). New tabs are named `Untitled 1`, `Untitled 2`, … and start with a single empty `code` cell (`cell1`).
- **Open a file into a new tab:** Click **Open** or press `Ctrl+O` (`⌘+O`). Selecting a `.mtsw` file opens it in a new tab labeled with the filename (for example, `lightspeed.mtsw`) and switches focus to it.
- **Switch tabs:** Click any tab in the tab strip. The active tab is highlighted with a white background that merges into the worksheet toolbar and scrolls into view automatically.

### Tab Indicators (Unsaved Changes & Running State)

| Indicator                                            | Meaning                                                                                                                                                                                                                                                                              |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **`•`** after tab name (e.g., `lightspeed.mtsw •`)   | The tab has unsaved changes relative to its initial or last-saved snapshot. **Running cells and producing new or changed results also marks the tab dirty**, because results are persisted in `.mtsw` files. Undoing all edits back to the saved state clears the dot automatically. |
| **`…`** after tab name (e.g., `lightspeed.mtsw • …`) | A calculation is currently executing in the background for this tab.                                                                                                                                                                                                                 |

You can switch to another tab while a calculation is running; the background run continues to completion, stores its results in that tab, and clears the `…` indicator when done.

### Closing Tabs & Windows

- **Close active or specific tab:** Click the **`×`** button on a tab, or press `Ctrl+W` (`⌘+W`) to close the active tab.
  - If a save is currently in progress on that tab, closing is blocked and the status bar displays **`Wait for the save to finish`**.
  - If the tab has unsaved changes, a **Save changes?** dialog prompts:
    > _Closing `<name>` will discard unsaved changes._
    > Buttons: **Cancel** | **Discard** (red) | **Save** (teal — saves first and closes only if the save succeeds without remaining dirty).
  - Closing a tab with an active run cancels its calculation worker. Closing a file-backed tab releases its file lock/token in the host process.
  - Closing the **last remaining tab** automatically opens a fresh `Untitled N` blank tab so the window always has an active worksheet.
- **Closing the desktop window:** If one or more tabs have unsaved changes, a native warning dialog appears:
  > **Discard unsaved changes in this window?**
  > _Choose Cancel to return to your workbooks and save your changes._
  > Buttons: **Cancel** (default) | **Discard changes**.

### Duplicate-File Handling

Workbench allows opening the same `.mtsw` file in more than one tab (each tab receives its own document token and records the file's SHA-256 digest at open/save time). Save conflict protection depends on whether the target path is the tab's own already-linked file:

- **Saving to a tab's own already-linked path** (**Save**, or **Save as…** targeting the same path): Workbench verifies only that the file on disk still matches that tab's last opened or saved SHA-256 digest—it does **not** check whether another open tab also holds a token for that path. Consequently, saving a tab to its own linked path succeeds whenever its recorded digest matches disk, which can overwrite changes saved from another tab that opened the same file (for example, if this tab opened after that save) and leaves any other tab holding an older digest out of sync. If the bytes on disk no longer match the saving tab's recorded digest (whether edited externally or saved from another duplicate tab), saving fails with **`This file changed outside Workbench. Use Save As to keep your edits.`**
- **Saving an unlinked tab or using Save as… to a different path:** If the target path is already linked to another open tab, Workbench rejects the save with **`The target is already open in another tab.`**

---

## 3. Application Menus & Toolbar Reference

### Native Application Menu

Workbench deliberately installs a minimal native Electron menu (`autoHideMenuBar: true` on Windows/Linux, where the menu bar stays hidden unless toggled with `Alt`):

- **macOS (`darwin`):** Standard **App** menu (`appMenu`: About, Hide, Quit, etc.) and **Edit** menu (`editMenu`: Undo, Redo, Cut, Copy, Paste, Select All, etc.).
- **Windows / Linux:** **Edit** menu (`editMenu`) only.

There is no native Reload menu item (preventing accidental reloads that would bypass unsaved-changes prompts), and all workbook actions live in the command bar, worksheet toolbar, and keyboard shortcuts.

### Top Command Bar (`#commands`)

| Control                                | Label / Tooltip                                         | Enabled / Visible State                                             | Behavior                                                                                                                                                                                                                    |
| -------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Toggle library** (`#library-toggle`) | `Toggle library` (book icon)                            | Visible only on compact windows (`≤ 1020 px` wide)                  | Opens or closes the slide-over Library drawer and focuses the search input when opened.                                                                                                                                     |
| **New** (`#new`)                       | `New` / `New workbook`                                  | Always enabled                                                      | Creates a new `Untitled N` tab with one empty `code` cell (`cell1`).                                                                                                                                                        |
| **Open** (`#open`)                     | `Open` / `Open workbook`                                | Always enabled                                                      | Opens the native `.mtsw` file picker and loads the chosen workbook into a new tab.                                                                                                                                          |
| **Save** (`#save`)                     | `Save` / `Save workbook`                                | Always enabled (in-flight saves on the same tab are deduplicated)   | Saves to the linked `.mtsw` file, or opens the **Save workbook** dialog if the tab has not been saved yet. May prompt to confirm YAML normalization (see [Section 9](#9-opening-saving-normalization-dialogs--mtsw-files)). |
| **Save options** (`#save-options`)     | `Save options` (chevron beside **Save**)                | Always enabled                                                      | Opens the **Save options** modal containing **Save as…**, which saves a copy to a new `.mtsw` path.                                                                                                                         |
| **Export** (`#export`)                 | `Export` / `Export static HTML with available results`  | Always enabled (one export at a time)                               | Opens the **Export HTML** save dialog and writes a self-contained static HTML5 report from the current snapshot without running cells.                                                                                      |
| **Run all** (`#run-all`)               | `Run all` / `Run all (Ctrl or Command + Shift + Enter)` | Disabled while the active tab is running or has `0` cells           | Executes every cell in the active tab in topological dependency order.                                                                                                                                                      |
| **Run cell** (`#run-cell`)             | `Run cell` / `Run cell (Ctrl or Command + Enter)`       | Hidden while running; disabled when no cell is selected             | Executes the selected cell and all of its transitive dependencies in order.                                                                                                                                                 |
| **Stop** (`#stop`)                     | `Stop` (red danger button)                              | Shown in place of **Run cell** only while the active tab is running | Cancels the active tab's calculation and terminates its worker thread.                                                                                                                                                      |
| **Settings** (`#settings`)             | `Settings` (gear icon)                                  | Always enabled                                                      | Opens the **Settings** dialog to configure **Result precision** and **Keypad angles**, and review shortcut reminders.                                                                                                       |

### Worksheet Toolbar (`#toolbar`)

| Control                       | Label / Tooltip                                             | Enabled State                                      | Behavior                                                                                                                                 |
| ----------------------------- | ----------------------------------------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **Workbook title** (`#title`) | Displays `metadata.title` (or tab name) / `Rename workbook` | Always enabled                                     | Opens the **Rename workbook** dialog (`Title` field + **Cancel** / **Apply**). Updates `metadata.title`, window title, and undo history. |
| **Cell count** (`#count`)     | `<N> cell` / `<N> cells`                                    | Read-only indicator                                | Live count of cells in the active workbook.                                                                                              |
| **Add cell** (`#add`)         | `Add cell`                                                  | Always enabled                                     | Opens the **Add cell** dialog with the 6 supported cell types.                                                                           |
| **Undo** (`#undo`)            | `Undo`                                                      | Disabled when the active tab's undo stack is empty | Reverts the last worksheet edit and focuses the restored active cell.                                                                    |
| **Redo** (`#redo`)            | `Redo`                                                      | Disabled when the active tab's redo stack is empty | Re-applies the last undone edit and focuses the restored active cell.                                                                    |

### Bottom Status Bar (`<footer>`)

| Control                             | Element                                                                                                       | Behavior                                                                                                                                                                                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Status message** (`#state`)       | Checkmark (`✓`) or alert (`!`) icon + status text                                                             | Reports lifecycle state (`Ready`, `Ready · Stored results`, `Running all cells…`, `Running <id>…`, `Completed · N cells`, `Stopped`, `Saved <name>`, `Exporting…`, `Exported HTML`, `Export cancelled`, or red error messages). Full text is also available on hover. |
| **Active cell** (`#selection`)      | `Active cell  ·  <id>` or `No selection`                                                                      | Shows the ID of the currently selected cell.                                                                                                                                                                                                                          |
| **Result precision** (`#precision`) | Dropdown: `5 significant digits` (default), `8 significant digits`, `12 significant digits`, `Full precision` | Changes how finite numeric results are displayed in the worksheet without re-running cells. Stored in `localStorage`.                                                                                                                                                 |
| **Keypad angle units** (`#angle`)   | Dropdown: `Radians` (default), `Degrees` (tooltip: `Applies to keypad trigonometry`)                          | Controls whether clicking `sin`, `cos`, or `tan` on the **Keypad** inserts radian examples or explicit degree units (`30 deg`). Stored in `localStorage`.                                                                                                             |

---

## 4. Keyboard Shortcuts Reference

Global workbook shortcuts are disabled while a modal dialog is open, during IME text composition, or when `Alt` is held.

### Workbook & Execution Shortcuts

| Action                                   | Windows / Linux            | macOS                | Notes                                                                                                                                                                                     |
| ---------------------------------------- | -------------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| New workbook tab                         | `Ctrl+N`                   | `⌘+N`                | Opens a blank `Untitled N` tab.                                                                                                                                                           |
| Open `.mtsw` workbook                    | `Ctrl+O`                   | `⌘+O`                | Opens the native file dialog.                                                                                                                                                             |
| Save workbook                            | `Ctrl+S`                   | `⌘+S`                | Saves to current file or opens Save dialog.                                                                                                                                               |
| Save as… (copy)                          | `Ctrl+Shift+S`             | `⌘+Shift+S`          | Always opens Save dialog for a new file.                                                                                                                                                  |
| Close active tab                         | `Ctrl+W`                   | `⌘+W`                | Prompts if the tab has unsaved changes.                                                                                                                                                   |
| Run active cell (+ prerequisites)        | `Ctrl+Enter`               | `⌘+Enter`            | Runs selected cell and its transitive dependencies.                                                                                                                                       |
| Run all cells                            | `Ctrl+Shift+Enter`         | `⌘+Shift+Enter`      | Runs the entire workbook in dependency order.                                                                                                                                             |
| Undo worksheet edit                      | `Ctrl+Z`                   | `⌘+Z`                | Works inside cell expression textareas too. Ignored inside `<input>` and `<select>` fields (such as Library search, Convert value, and dialog inputs), where native text undo applies.    |
| Redo worksheet edit                      | `Ctrl+Shift+Z` or `Ctrl+Y` | `⌘+Shift+Z` or `⌘+Y` | Same `<input>` / `<select>` exception as Undo.                                                                                                                                            |
| Dismiss dialog / close drawer / stop run | `Escape`                   | `Escape`             | Priority order: (1) closes an open modal dialog, (2) closes the compact-mode Library drawer and restores focus to **Toggle library**, (3) stops an active calculation in the current tab. |

### Panel, Dialog & Native Editing Shortcuts

| Context                                              | Shortcut                                                      | Action                                                                               |
| ---------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **Search library** input                             | `Enter`                                                       | Moves focus to the Library **Insert** button (when a preview entry is shown).        |
| **Library** item list                                | Double-click item                                             | Immediately inserts the entry into the active cell expression.                       |
| **Convert** value input (`#convert-value`)           | `Enter`                                                       | Moves focus to the converter's **Insert** button (when a valid conversion is ready). |
| Modal dialogs with **Apply**                         | `Enter`                                                       | Submits the form and closes the dialog (or shows an inline validation error).        |
| Text inputs & cell editors (via Electron `editMenu`) | `Ctrl+X` / `C` / `V` / `A` (`⌘+X` / `C` / `V` / `A` on macOS) | Native Cut, Copy, Paste, and Select All.                                             |

---

## 5. Working with Cells

### Supported Cell Types

Workbench supports **6 cell types** (matching `@danielsimonjr/mathts-workbook` execution and export):

| Type                | Evaluation Behavior                                                                                                              | Result Column in Editor                                                                                     | HTML Export Appearance                                                   |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| **`code`**          | Evaluated as a MathTS expression in the scope of its direct `dependsOn` cells.                                                   | Formatted result (numbers respect **Result precision**; click to inspect/copy full value).                  | Source code block + output (or error) box.                               |
| **`test`**          | Evaluated as a MathTS boolean assertion in the scope of its direct `dependsOn` cells. Non-boolean results produce an error.      | `✓ Passed` (green) for `true`, `Failed` (red) for `false`, or `Error · …` (red). Clickable to inspect/copy. | Status badge (`✓`, `✗`, `⚠`, or `○`) + expression.                       |
| **`data`**          | Parsed safely as YAML (a superset of JSON—supports arrays, objects, numbers, strings).                                           | Formatted parsed value; available as a variable to downstream cells.                                        | Formatted data block.                                                    |
| **`equation`**      | Display-only MathTS formula; **not evaluated** during runs.                                                                      | **`Preview equation`** button whenever content is non-empty (renders via SciEngJS).                         | Centered native MathML (`<math>`).                                       |
| **`markdown`**      | Display-only Markdown prose; **not evaluated** during runs.                                                                      | `—` (muted, disabled).                                                                                      | Rendered HTML prose.                                                     |
| **`visualization`** | Display-only YAML chart specification (`type`: `line` / `scatter` / `bar`, `title`, `x: { label, data }`, `y: { label, data }`). | `—` (muted, disabled).                                                                                      | Inline SVG chart resolved from referenced cell outputs or inline arrays. |

> **Example `visualization` cell content:**
>
> ```yaml
> type: line
> title: 'Vacuum: frequency vs wavelength (ν = c/λ)'
> x: { label: 'wavelength λ (m)', data: lambdas }
> y: { label: 'frequency ν (Hz)', data: nus }
> ```

### Visual Anatomy of a Cell Row

Each row in the worksheet canvas has five columns:

1. **`#`** — 1-based row number.
2. **`Cell`** — Clickable button displaying a **type/content badge**, the bold **Cell ID**, and a subtitle showing `Uses <dep1>, <dep2>` (when `dependsOn` is set) or the cell type (for `data`, `equation`, `markdown`, and `visualization` cells).
   - **Row badges:**
     - `✓` (green): `test` cell
     - `∫` (violet): `equation` cell
     - `¶` (blue): `markdown` cell
     - `▥` (blue): `visualization` cell
     - `≡` (blue): `data` cell, or a `code` cell containing a `to` unit conversion (e.g., `1 KiB to B`)
     - `√` (violet): `code` cell starting with `sqrt(`
     - `∿` (blue): `code` cell starting with `sin(`, `cos(`, or `tan(`
     - `Σ` (green): `code` cell with one or more dependencies
     - `#` (blue): standalone `code` cell with no dependencies
3. **`Expression`** — Multi-line monospace editor. When unfocused, numeric literals are highlighted in **blue** and function names (identifiers followed by `(`) in **teal**. When focused, the plain textarea activates with a teal outline for clean editing.
4. **`Result`** — Interactive output button (value, `✓ Passed`, `Failed`, `Error · …`, `Stale`, `—`, or `Preview equation`).
5. **`…`** — **Options for `<id>`** button (opens **Cell settings**).

### Creating, Selecting, Reordering & Deleting Cells

- **Add a cell:** Click **Add cell** in the worksheet toolbar (or **Add your first cell** on an empty worksheet) and pick one of **Code**, **Test**, **Data**, **Equation**, **Markdown**, or **Visualization**. Workbench assigns the lowest unused `cellN` ID (`cell1`, `cell2`, …), appends the row to the bottom, selects it, and focuses its editor.
  - _Tip:_ Inserting from the Library, Keypad, or Converter while a worksheet has `0` cells automatically creates `cell1` (`code`) first.
- **Select a cell:** Click anywhere on a row or focus its textarea. The active row highlights in mint green with a 5 px teal left accent bar, and the footer updates to `Active cell · <id>`.
- **Configure, rename, reorder, or delete a cell:** Click the cell's **name/badge** button or its **`…`** button to open **Cell settings**:
  - **Cell ID:** Must start with a letter or underscore and contain only letters, digits, or underscores (`/^[A-Za-z_][A-Za-z_0-9]*$/`). Must be unique across the workbook. You cannot rename a cell while another cell lists it in `Depends on` (remove that dependency first). Renaming does **not** rewrite expression text in other cells.
  - **Cell type:** Switch between `code`, `test`, `data`, `equation`, `markdown`, and `visualization`.
  - **Depends on:** Comma-separated list of upstream cell IDs (for example, `eps0, mu0`). Every listed ID must exist and cannot introduce a self-reference or cycle.
  - **Move up / Move down:** Reorders the cell by one row (**Move up** is disabled on the first row; **Move down** is disabled on the last row). _Drag-and-drop reordering is not used._
  - **Delete cell:** Removes the cell permanently (undoable via `Ctrl/⌘+Z`). Refused if another cell depends on it (`“<other>” depends on “<id>”. Remove that dependency first.`).
  - **Preview equation:** Shown for non-empty `equation`, `code`, and `test` cells.

### Dependencies & Stale-Cell Propagation

- **Explicit, direct scope:** A cell can only reference variables for cell IDs explicitly listed in its **Depends on** field. Variable injection is **non-transitive** (a cell receives its direct dependencies, not its dependencies' dependencies), while execution order resolves the full transitive ancestor graph.
- **Automatic invalidation:** Editing a cell's expression or changing its settings (`Cell ID`, `Cell type`, or `Depends on`) immediately marks that cell **and all of its transitive dependents** (including both branches of diamond dependency graphs) as **Stale** and clears their cached outputs.
- **Visual stale state:** Stale cells display muted **`Stale`** in the Result column (except `markdown`/`visualization`, which show `—`, and non-empty `equation` cells without errors, which keep **`Preview equation`**).
- **Partial-run invalidation:** When you run a single cell (**Run cell**), if any computed cell's status or value changes compared to its previous stored result, downstream dependents that were not part of that partial run are automatically marked **`Stale`** and stripped of their outdated outputs.
- **Edits during execution:** If you edit the sheet while a calculation is in flight, Workbench discards the stale worker reply when it returns and displays **`Edited during run · Run again for current results`**.

---

## 6. Running Cells & Workbooks

### Running & Stopping

- **Run all** (`Ctrl+Shift+Enter` / `⌘+Shift+Enter`): Evaluates every cell in topological dependency order. Execution is **continue-on-error**—an error or failed test in one cell is recorded without aborting unrelated cells.
  - When all cells succeed/pass, the status bar reports **`Completed · <N> cells`**.
  - If any cell errors or any `test` cell fails, the status bar highlights in red: **`Check failed tests and cell errors`**.
- **Run cell** (`Ctrl+Enter` / `⌘+Enter`, or the teal **Run** key on the Scientific Keypad): Evaluates the currently selected cell **along with all of its transitive prerequisite cells** in dependency order.
- **Stop** (red **Stop** button replacing **Run cell** during execution, or press `Escape` when no dialog or compact library drawer is open): Immediately cancels the active run, terminates the worker thread, and sets the status bar to **`Stopped`**.

> Workbench exposes **Run all**, **Run cell**, and **Stop**—there is no separate "Run Stale" or "Run From Here" command.

### Reading, Formatting & Inspecting Results

| Result Display                                           | Styling          | Clickable?    | Meaning                                                                                                                                  |
| -------------------------------------------------------- | ---------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `<value>` (e.g., `7.4162`, `1024 B`, `[[1, 3], [2, 4]]`) | Purple monospace | Yes           | Computed output. Finite numbers are rounded to the active **Result precision** (`5`, `8`, `12` significant digits, or `Full precision`). |
| `✓ Passed`                                               | Bold green       | Yes           | `test` cell evaluated to `true`.                                                                                                         |
| `Failed`                                                 | Red              | Yes           | `test` cell evaluated to `false`.                                                                                                        |
| `Error · <message>`                                      | Red              | Yes           | Parse, syntax, dependency, or runtime error in this cell.                                                                                |
| `Stale`                                                  | Muted gray       | No (disabled) | Cell or an upstream dependency changed since the last run.                                                                               |
| `—`                                                      | Muted gray       | No (disabled) | Cell has not been run yet, or is a display-only `markdown` / `visualization` cell.                                                       |
| `Preview equation`                                       | Purple monospace | Yes           | Non-empty `equation` cell (opens the SciEngJS **Equation preview** dialog).                                                              |

Clicking any enabled result button (other than `Preview equation`) opens the **`<cellId> · Result`** dialog showing the **full unrounded value or formatted output** and a **Copy result** button (copies to clipboard and displays `Copied`).

### Worker Lifecycle & Safety Limits

Calculations never run on the UI thread:

- **Isolated Node.js worker (`worker.mts`):** Runs with a **512 MiB** V8 old-generation heap limit (`maxOldGenerationSizeMb: 512`).
- **Fresh scope per run:** One idle worker may be reused between successful runs to keep MathTS loaded, but every run creates a brand-new `WorkbookExecutor`, so tabs never leak state into each other.
- **Timeout:** Each run is capped at **30 seconds** (`The calculation timed out.`).
- **Concurrency:** At most **2 runs** can execute simultaneously across tabs in one window (`Wait for a running calculation to finish.`).
- **Payload limit:** Serialized run results cannot exceed **4 MiB** (`Results exceed 4 MiB. Run a smaller selection.`).
- **Value serialization:** Plain JSON-safe values (finite numbers, strings, booleans, `null`, plain objects/arrays) retain their typed `value` so **Result precision** can reformat numbers live. Rich MathTS instances (units, complex numbers, fractions, BigNumbers, matrices) are converted to their formatted display text (`formatResult`).

---

## 7. Equation Preview (SciEngJS)

Workbench includes an **on-demand, offline equation renderer** powered by **SciEngJS** (`@danielsimonjr/sciengjs`) that typesets MathTS expressions as high-DPI PNG images **without evaluating them**.

### How to Trigger Equation Preview

- **For `equation` cells:** Click **`Preview equation`** directly in the cell's **Result** column (available whenever the cell has non-empty text and no error).
- **For `code`, `test`, or `equation` cells:** Open **Cell settings** (click the cell name or `…`) and click **`Preview equation`** at the bottom of the dialog (shown whenever the cell has non-empty content).

### How Rendering Works

1. The **Equation preview** dialog opens immediately, showing the raw expression and the status **`Rendering equation locally…`**.
2. The main process spawns a dedicated, single-use `worker_threads` worker (`preview-worker.mts`, **384 MiB** heap cap), completely independent of calculation workers.
3. The worker parses the expression with `@danielsimonjr/mathts-functions` (`parse`), converts the AST to MathML via `@danielsimonjr/mathts-expression` (`mathMLDocument`), and renders a 2×-scaled PNG via SciEngJS with `allowNetwork: 'none'`.
4. Once complete, the PNG replaces the status text inside the dialog.

### Limits & Error Handling

- **Expression length:** Non-empty and at most **2,048 characters** (`Enter a MathTS expression of up to 2,048 characters to preview.`).
- **Single preview at a time:** Only one preview may render at once (`Wait for the current equation preview to finish.`).
- **Timeouts & size caps:** SciEngJS render timeout is **12 seconds** (outer worker timeout **30 seconds**); MathML source caps at `32,768` math chars / `65,536` bytes and `192 MiB` renderer memory; rendered PNGs must be `≤ 1 MiB` and `≤ 4,000,000` pixels (`Equation preview is too large. Try a shorter expression.`).
- **Fallback on error:** Syntax or rendering errors appear in red inside the preview dialog; the cell's expression text is never modified.

---

## 8. Scientific Tools: Library, Keypad & Unit Converter

The three scientific tools mount once per window and persist as you switch across workbook tabs. Every **Insert** action places text at the active cell's cursor position (replacing any highlighted selection) and focuses the cell editor.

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

Located directly beneath the worksheet canvas, the **Keypad** starts expanded and can be collapsed or expanded by clicking the **`Keypad`** header bar (`#keypad-toggle`).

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

## 9. Opening, Saving, Normalization Dialogs & `.mtsw` Files

### Opening `.mtsw` Files

Clicking **Open** (`Ctrl/⌘+O`) opens a native file dialog filtered to `.mtsw` (`MathTS workbook`). Before loading, Workbench enforces:

- **File extension & type:** Must be a regular `.mtsw` file (directories and symbolic links are rejected).
- **Size & encoding:** Valid UTF-8 up to **4 MiB**.
- **Schema & graph validation:** Must be workbook **version `1.0`** (unquoted YAML `1` is accepted), parse with zero errors and zero warnings, and contain no dependency cycles.

Opening a workbook displays any stored cell `output` / `error` values without executing any code. Always inspect untrusted workbooks before clicking **Run all** or **Run cell**.

### Saving & Save As

- **Save (`Ctrl/⌘+S`):** Writes directly to the tab's linked file if it was already opened from or saved to disk; otherwise opens the native **Save workbook** dialog with a cross-platform sanitized filename suggestion.
- **Save as… (`Ctrl/⌘+Shift+S`, or `Save ▾` → `Save options` → `Save as…`):** Always opens the **Save workbook** dialog to save to a new `.mtsw` file, links the tab to the new file, and clears the dirty indicator (unless you edited the sheet while the dialog was open).
- **Atomic writes:** Files are written atomically via `@danielsimonjr/mathts-workbook`'s `Session.save()`. If a save fails, the previous document token remains valid.

### The YAML Normalization Confirmation Dialog

When you open an existing `.mtsw` file, Workbench compares the raw bytes on disk against the canonical output of `serializeWorkbook(workbook)`. If the two differ—for example, because the original file contains **YAML comments, custom/extension fields omitted by the standard document model, custom key ordering, quoting styles, or formatting**—Workbench flags the document as needing normalization confirmation.

The first time you click **Save** to overwrite that same original file, a native warning dialog asks:

> **Rewrite `<filename>` as normalized YAML?**
> _Comments, custom fields and formatting may be lost. Choose Cancel and use Save as to keep the original._
> Buttons: **Cancel** (default) | **Overwrite original**

- Choose **Cancel** to leave the original file untouched, then use **Save as…** (`Ctrl/⌘+Shift+S`) to write a normalized copy to a new filename.
- Choose **Overwrite original** to replace the file with normalized YAML. Subsequent saves to that file will no longer show the prompt.

### `.mtsw` File Format Overview

A `.mtsw` workbook is a UTF-8 YAML document with four top-level sections:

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

## 10. Exporting Static HTML

Click **Export** in the top command bar to generate a single, **offline, self-contained HTML5 report** (with an inlined stylesheet and zero external network requests).

### How Export Works

1. Workbench takes a snapshot of the active tab's **current in-memory state—including unsaved edits**.
2. A native **Export HTML** save dialog opens, suggesting `<sanitized-title>.html`.
3. Workbench invokes the `@danielsimonjr/mathts-workbook` CLI exporter with `--format html --no-run` in a temporary directory (30-second timeout; temp files are cleaned up automatically).
4. **Export does not execute any cells.** Click **Run all** _before_ clicking **Export** if you want up-to-date computed values, test badges, and resolved chart series in the report.

### What Is Included in the Exported HTML

- **Document header:** Escaped `title`, `author`, `description`, and `tags` pills.
- **`markdown` cells:** Rendered to formatted HTML prose.
- **`equation` cells:** Parsed into native **MathML** (`<math>`).
- **`code` cells:** Source code block plus stored output (or red error box).
- **`test` cells:** Colored circular status badge—green `✓` (pass), red `✗` (fail), amber `⚠` (error), or gray `○` (never run / no cached result)—alongside the assertion expression.
- **`data` cells:** Formatted output (or error) block.
- **`visualization` cells:** Pre-rendered inline **SVG** charts (`line`, `scatter`, or `bar`) resolved from referenced cell outputs or inline arrays. If a referenced cell has no cached output, the chart shows a diagnostic note naming the unresolved cell IDs (re-run the workbook before exporting to fix it).

---

## 11. Settings, Undo & Redo

### Settings Dialog & Local Preferences

Click the **Settings** gear icon (`#settings`) in the top command bar to adjust:

- **Result precision:** `5 significant digits` (default), `8 significant digits`, `12 significant digits`, or `Full precision`. Affects display only—underlying values and stored outputs are unchanged.
- **Keypad angles:** `Radians` (default) or `Degrees`. Controls only the explicit angle units inserted by Keypad trigonometric buttons (`sin`, `cos`, `tan`); existing expressions retain their units.

Both preferences are mirrored in the bottom status bar dropdowns and persisted locally via `localStorage`.

### Undo & Redo

- **Per-tab history:** Each open tab maintains its own undo and redo stacks with up to **100 undo frames**.
- **What is recorded:**
  - Expression text edits (consecutive edits inside the same cell coalesce into a single undo step until you leave the textarea, edit another cell, rename the workbook, run, or save).
  - Adding, deleting, and reordering (**Move up** / **Move down**) cells.
  - Modifying cell settings (**Cell ID**, **Cell type**, **Depends on**).
  - Renaming the workbook title.
- **State restored:** Each undo/redo step restores the full workbook snapshot, selected cell, stale markers, and stored results map from that point in time. Making any new edit clears the redo stack.
- **Controls:** **Undo** (`#undo`) and **Redo** (`#redo`) buttons in the worksheet toolbar, or `Ctrl/⌘+Z`, `Ctrl/⌘+Shift+Z`, and `Ctrl/⌘+Y`.

---

## 12. Troubleshooting & Error States

Workbench surfaces errors in four places depending on context:

1. **Status bar (red alert) + `Could not finish` dialog:** Host, file I/O, export, worker, or command errors.
2. **Cell Result column (`Error · <message>` in red):** Per-cell syntax, runtime, or assertion type errors (click the red result button to read or copy the full error text).
3. **Inline dialog alerts:** Validation errors inside **Cell settings** or **Equation preview** (leaves cell source untouched).
4. **Converter output (`Enter a number` / `Unavailable`):** Invalid numeric input or out-of-range unit conversion.

### Common Errors & Recovery

| Symptom / Error Message                                                                              | Cause                                                                                                                                    | How to Resolve                                                                                                            |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `MathTS Workbench requires Electron…` on CLI launch                                                  | Electron is not installed in the environment.                                                                                            | Install Electron (`npm install electron` or `bun install` in the monorepo; retry `bunx install-electron` if interrupted). |
| `Expected a .mtsw file.` / `Choose a regular file, not a directory or symbolic link.`                | Selected file does not end in `.mtsw` or is a directory/symlink.                                                                         | Select a regular local `.mtsw` file (or `.html` when exporting).                                                          |
| `File exceeds the workbench limit of 4 MiB.` / `Workbook exceeds 4 MiB.`                             | File or serialized workbook is larger than 4 MiB.                                                                                        | Reduce embedded data/outputs or split the workbook into smaller `.mtsw` files.                                            |
| `Unsupported workbook version. Workbench reads version 1.0.`                                         | `version` field is missing or not `"1.0"`.                                                                                               | Ensure the `.mtsw` file declares `version: "1.0"`.                                                                        |
| `Dependency cycle: a → b → a` / `Dependency “…” would create a cycle.`                               | Two or more cells form a circular `dependsOn` reference.                                                                                 | Open **Cell settings** and remove the cyclic ID from **Depends on** (or edit the `.mtsw` file before opening).            |
| `“B” depends on “A”. Remove that dependency first.`                                                  | Attempted to rename or delete cell `A` while cell `B` lists `A` in `Depends on`.                                                         | Open **Cell settings** for `B`, remove `A` from **Depends on**, then rename or delete `A`.                                |
| `This file changed outside Workbench. Use Save As to keep your edits.`                               | The open `.mtsw` file was modified or removed on disk (externally or from another duplicate tab) after this tab opened or last saved it. | Press `Ctrl/⌘+Shift+S` (**Save as…**) to save your edits to a new file without overwriting external changes.              |
| `The target is already open in another tab.`                                                         | Attempted to save an unlinked tab or use **Save as…** to a different `.mtsw` path that is already open in another tab.                   | Close the other tab first or save to a different filename.                                                                |
| `The operation failed. Check the selected file and permissions.`                                     | Native filesystem or child-process error (raw paths are scrubbed for sandbox safety).                                                    | Verify the target directory exists, is writable, and is not locked by another process.                                    |
| `The calculation timed out.` / `The calculation worker stopped.`                                     | A run exceeded the **30-second** limit or exhausted the **512 MiB** worker heap.                                                         | Simplify the expression or reduce input size; the terminated worker respawns automatically on your next run.              |
| `Wait for a running calculation to finish.`                                                          | Two tabs are already running calculations simultaneously.                                                                                | Wait for one run to finish, or switch to a running tab and click **Stop** (`Escape`).                                     |
| `Results exceed 4 MiB. Run a smaller selection.`                                                     | Combined formatted outputs from a run exceed the 4 MiB IPC payload cap.                                                                  | Reduce large array/matrix outputs or use **Run cell** on a smaller selection.                                             |
| `Edited during run · Run again for current results`                                                  | You edited the active workbook while a calculation was in flight.                                                                        | Click **Run cell** or **Run all** again once your edits are complete.                                                     |
| `test cell must evaluate to a boolean, got <type>`                                                   | A `test` cell returned a number/string/etc. instead of `true` or `false`.                                                                | Use a comparison expression such as `sum == 55` or `abs(a - b) < 1e-6`.                                                   |
| `Enter a MathTS expression of up to 2,048 characters to preview.` / `Equation preview is too large…` | Preview expression is empty, > 2,048 characters, or renders > 1 MiB / > 4M pixels.                                                       | Shorten the expression before clicking **Preview equation**.                                                              |
| `Wait for the current equation preview to finish.`                                                   | Another equation preview is already rendering.                                                                                           | Wait for the current preview (max 12–30 s) or close its dialog and retry.                                                 |
| Exported HTML chart says `chart data did not resolve`                                                | **Export** runs with `--no-run` and referenced data/code cells had no cached results.                                                    | Click **Run all** in Workbench first, then click **Export** again.                                                        |
| Converter shows `Enter a number` or `Unavailable`                                                    | Non-decimal input (e.g., `0x10`, `NaN`) or conversion overflow/underflow.                                                                | Enter a finite decimal or scientific-notation number (e.g., `2.5e3`) within representable range.                          |

---

## 13. Related Documentation

- [Workbench README](./README.md) — Quick-start instructions, verification commands, and package overview.
- [MathTS Workbench Architecture Specification](../docs/Architecture/Workbook/MATHTS_WORKBENCH_SPECIFICATION.md) — Full `.mtsw` format, execution model, and architectural specification.
