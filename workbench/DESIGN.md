# MathTS Workbench design

[Tracking issue #3172](https://github.com/danielsimonjr/MathTS/issues/3172) · [Workbook specification](../docs/Architecture/Workbook/MATHTS_WORKBENCH_SPECIFICATION.md#11-ui-integration)

## Editing and checking a calculation

An engineer opens an example, checks cell `n`, changes it from 10 to 11 and runs the dependent sum. The answer changes from 55 to 66. The assertion expecting 55 then fails when the engineer runs the whole document. A failed assertion is useful evidence. It must stay distinguishable from an invalid expression or a stale result.

The engineer can use **Problems** to jump to the failed assertion, inspect its direct input `sum`, and switch to **Source** to edit the expected value. Returning to **Notebook** places the calculation back among its explanatory notes, equations and results. Changing views never triggers a calculation.

## Layout

- A white command bar holds local file actions, Run all, Run cell, Stop while busy, and settings. The document strip below it identifies open tabs and unsaved work.
- A library at the left has a search box, category selectors, disclosure groups and an insertion preview. Changing an entry does not run its example. Narrow windows can hide the library without losing the current selection.
- The center has two views of the same worksheet. **Notebook** shows the cell sequence and results. **Source** gives the selected cell the full editing area. The worksheet toolbar keeps the view switch, graph, cell creation and history controls within reach.
- The right-hand navigator provides a searchable outline, a list of problems and links to related cells. It remains independent of the formula library so a user can search the workbook without losing the selected library entry.
- A collapsible scientific keypad and conversion strip insert editable MathTS syntax at the last selection. A status strip shows the active cell, run state and preferences. When space is limited preserve the editor first and keep tools reachable by scrolling or disclosure.
- Use deep blue-black text on white with pale gray dividing lines. Reserve dark teal for actions, light mint for the current row, blue for numeric syntax, purple for results and contrasting text for exceptions. Use system UI type, monospace expressions, tabular numbers, restrained corner rounding and line icons. All controls need a label, a visible focus state and keyboard activation. Keyboard and pointer edits share the same mutation path.

## Shared document model

Each tab owns a `Sheet`. Its workbook, selection, history, results and stale markers are shared by both views. Edits go through the model, including library, keypad and unit insertions. The editor buffer contains the selected cell's source. The workbook serializer alone handles file metadata, stored outputs and MDZ packaging.

Only IDs listed in a cell's `dependsOn` array enter its evaluation scope. For instance, `root` depends on `sum`, and `sum` depends on `n`. Editing `n` invalidates both downstream results, but `root` needs its own explicit dependency to use `n` directly. Text in a comment, a note or a completion suggestion cannot change that graph. A run receives a snapshot. The model discards a late reply if the user edited the sheet during execution.

## Notebook and Source

Notebook keeps the active input editable. Inactive notes support headings, lists, emphasis and inline code through text nodes and a small set of DOM elements. HTML and image references in a workbook remain inert. Eligible expressions, tests and equation cells show their source immediately while visible rows request local typesetting. One worker processes the queue, with manual previews taking priority. Removing a row or changing view cancels pending display work. A failed render or decode leaves the original source readable.

Source uses the editor from `@danielsimonjr/fourjs-ui/editor` in FourJS UI 0.4.0. The MathTS language provider combines catalog functions and constants with the selected cell's direct dependencies. A dependency takes precedence over a catalog entry of the same name. Completions and hover help read the model and catalog without evaluation. Find and replace operate on the selected cell. The editor command palette exposes editing actions, while file operations, worksheet undo and redo, and execution remain Workbench commands.

## Workbook navigation

The navigator indexes cells in document order. Search accepts an ID, cell type, source text, diagnostic text or a one-based position such as `#4`. **Depends on** lists direct inputs and **Used by** lists direct consumers. Following a link selects a cell without modifying source or history. Search stays active while editing and resets when the user switches workbooks.

**Problems** lists errors, missing inputs and failed tests. Stale results have a separate label in the outline. The navigator reads verdicts from `Sheet.results` so a stored MDZ assertion cannot appear to have passed before an explicit run.

## Responsibilities and safety

1. The desktop workspace declares the editor and Electron dependencies separately from the Workbook runtime. Headless Workbook clients can read, edit and execute documents without the desktop UI.
2. The renderer content security policy allows local scripts and stylesheets. FourJS creates an editor style element at runtime. The build hashes the exact bytes of its `EDITOR_BASE_CSS` with SHA-256 and inserts that digest into the stylesheet policy. Style attributes remain available for layout. Workbook content cannot supply arbitrary stylesheets or executable scripts.
3. A sandboxed renderer calls a small, context-isolated preload bridge. The main process chooses paths, checks the sender, tracks document handles, reports external changes and delegates to the public workbook runtime. A timed worker isolates expensive runs. Export uses the existing workbook exporter. No untrusted paths, HTML, commands or general IPC API cross into the renderer.
4. Only an explicit calculation may execute workbook cells. The host owns a byte snapshot for each file token. Open and save use the workbook library to verify archives, check for concurrent edits and preserve unchanged source bytes. Each MDZ run requires fresh consent in a native prompt. [New version 1 documents default to MDZ](https://github.com/danielsimonjr/MathTS/issues/3168). Existing YAML files retain their format, and version 2 requires YAML. Edited legacy YAML can lose comments or formatting during serialization. Save As preserves the original.
5. FourJS routes keyboard and toolbar commands through one event emitter. FourJS UI provides the library's category selector and the keypad. SciEngJS handles the optional rendering step. A separate worker parses a MathTS expression without evaluating it, generates Presentation MathML and requests an offline PNG. Validate the MIME type, signature, byte size and pixel count before returning a data URL for a native image with a source-text alternative. Leave static HTML exports on the workbook CLI so readers keep the existing document structure, accessible mathematics and supported charts.

## Verification

1. Test dialogs, serialization, worker cancellation, export and conflict handling. Check that stale previews cannot replace newer source.
2. Exercise navigation, dependency scope and diagnostics with forward references, missing IDs, stale results and shared workbooks. Check selection and undo history across views and tabs.
3. Check completion and scientific insertions against the real engine. Exercise decimal and binary unit prefixes. Test keyboard navigation and narrow layouts.
4. Build the desktop app, run the integration and desktop smoke suites, check the headless build, then publish launch instructions and CI evidence. Merge the implementation only with green checks. Signed distribution, updates and remote collaboration are outside this release.
