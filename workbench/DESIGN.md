# MathTS Workbench design and implementation plan

[Tracking issue #3172](https://github.com/danielsimonjr/MathTS/issues/3172) · [Workbook specification](../docs/Architecture/Workbook/MATHTS_WORKBENCH_SPECIFICATION.md#11-ui-integration)

## First complete workflow

An engineer opens an example, checks cell `n`, changes it from 10 to 11 and runs the dependent sum. The answer changes from 55 to 66. The assertion expecting 55 then fails when the engineer runs the whole document. A failed assertion is useful evidence. It must stay distinguishable from an invalid expression or a stale result.

The reference screenshots show the value of keeping an editable calculation tape, a categorized object browser, a keypad, a conversion strip and current modes in one window. Use these interaction patterns with original MathTS controls.

## Layout

- A white command bar holds local file actions, Run all, Run cell, Stop while busy, and settings. The document strip below it identifies open tabs and unsaved work.
- A library at the left has a search box, category selectors, disclosure groups and an insertion preview. Changing an entry does not run its example. Narrow windows can hide the library without losing the current selection.
- The center is a scrollable numbered worksheet. Cell type, ID, dependencies, editable source and right-aligned answer share a row. A current-row stripe, text labels and focus outlines complement color. Row actions expose identity, dependencies, order and deletion. The title, cell count, add menu, undo and redo sit directly above the sheet.
- A collapsible scientific keypad and conversion strip insert editable MathTS syntax at the last selection. A status strip shows the active cell, run state and preferences. When space is limited preserve the editor first and keep tools reachable by scrolling or disclosure.
- Use deep blue-black text on white with pale gray dividing lines. Reserve dark teal for actions, light mint for the current row, blue for numeric syntax, purple for results and contrasting text for exceptions. Use system UI type, monospace expressions, tabular numbers, restrained corner rounding and line icons. All controls need a label, a visible focus state and keyboard activation. Keyboard and pointer edits share the same mutation path.

## Responsibilities and safety

1. The desktop workspace declares its dependencies separately from the workbook runtime. Electron and the two published FourJS packages stay outside the library consumers' dependency graph. FourJS UI manages retained controls and activation. Its browser projection supplies semantic elements and the stylesheet supplies the skin. Native textareas retain selection, input methods, undo and clipboard behavior.
2. A per-tab document model keeps workbook source separate from presentation state. Clone a revision before execution. Mark affected results stale after edits and discard replies from superseded runs. Explicit cell dependencies are authoritative. The ID is the binding, so entering an assignment is unnecessary. Keep application preferences out of mathematical source. Angle helpers insert explicit units.
3. A sandboxed renderer calls a small, context-isolated preload bridge. The main process chooses paths, checks the sender, tracks document handles, reports external changes and delegates to the public workbook runtime. A timed worker isolates expensive runs. Export uses the existing workbook exporter. No untrusted paths, HTML, commands or general IPC API cross into the renderer.
4. Only an explicit calculation may execute workbook cells. The host owns a byte snapshot for each file token. Open and save use the workbook library to verify archives, check for concurrent edits and preserve unchanged source bytes. Each MDZ run requires fresh consent in a native prompt. Edited legacy YAML can lose comments or formatting during serialization. Keep original files available via Save as. The [MDZ adoption tracker](https://github.com/danielsimonjr/MathTS/issues/3168) covers the later switch of the new-document default.
5. FourJS routes keyboard and toolbar commands through one event emitter. FourJS UI provides the library's category selector and the keypad. SciEngJS handles the optional rendering step. A separate worker parses a MathTS expression without evaluating it, generates Presentation MathML and requests an offline PNG. Validate the MIME type, signature, byte size and pixel count before returning a data URL for a native image with a source-text alternative. Leave static HTML exports on the workbook CLI so readers keep the existing document structure, accessible mathematics and supported charts.

## Implementation order and verification

1. Pin FourJS and its UI, define the bridge and implement dialogs, serialization, worker cancellation, export and conflict tests.
2. Implement tab state, history, invalidation and result reconciliation. Test shared dependencies, missing IDs, cycles, delayed replies, tab isolation and failures.
3. Project the library, keypad and worksheet. Check every offered insertion against the real engine. Exercise decimal and binary unit prefixes. Test keyboard selection and narrow layouts.
4. Build the desktop app, run the integration and desktop smoke suites, check the headless build, then publish launch instructions and CI evidence. Merge the implementation only with green checks. Signed distribution, updates and remote collaboration are outside this release.
