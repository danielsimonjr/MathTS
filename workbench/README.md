# MathTS Workbench

Edit and run local `.mtsw` scientific workbooks in a desktop window. Workbench is a workspace package (`@danielsimonjr/mathts-workbench`) in this checkout. The [workbook library](../workbook/README.md) and CLI work independently.

## Launch from a checkout

Use the Bun version pinned in the root `package.json`, Node.js 22.12 or newer (CI uses 24), and a desktop supported by Electron. Run these commands at the repository root.

```sh
bun install --frozen-lockfile
bun run build
bun run --filter @danielsimonjr/mathts-workbench start
```

The first launch downloads the pinned Electron binary. A Linux desktop needs GTK 3, NSS and the other standard Electron runtime libraries. If the download is interrupted, retry `bunx install-electron`. If imports under `dist/` are missing, run the root build again. Use the desktop session of an ordinary user with Chromium sandbox support.

## Try a calculation

1. The **Getting started** tab opens with stored examples. Change `n` from `10` to `11`. The answers for `sum`, `root` and `check` become stale.
2. Select the `sum` expression and press **Run cell**. Its answer is now `66`. Running the whole sheet also recomputes `root` and fails the assertion `sum == 55`. Change the test to `sum == 66` and run it again.
3. Click a cell name or its **…** button to inspect its ID, type and dependencies. Enter the IDs used in an expression under **Depends on**. Remove references before renaming or deleting a dependency. **Add cell** creates a new row. The title above the sheet is editable.
4. Choose **Preview equation** in the settings of a code, equation or test cell. SciEngJS renders a local PNG from the MathTS expression without evaluating the cell. Equation rows also offer this action directly. Select a numeric result for its full value and a copy button.
5. Open [the speed-of-light example](../examples/lightspeed.mtsw) for a larger document with equations, data, a visualization and tests. Select **Run all** before **Export** to include fresh results. Export writes a static HTML report from the current snapshot, including unsaved edits, without running any cells.

## Scientific tools

- Select part of an expression, search **Functions**, **Constants** or **Units**, and choose **Insert**. Enter in search focuses the insertion button. The library inserts the displayed example and selects its first argument where applicable. On compact windows the book button opens the library.
- Click the keypad heading to collapse it. Keypad angle mode inserts explicit units in trigonometric functions. Precision affects the display of numeric results. Both settings are local to the app.
- **Convert** previews compatible units. Try `1 kB` and `1 KiB` with `B` as the target. The results are 1,000 and 1,024 respectively. Enter in the value field focuses **Insert**, which places the editable conversion in the selected expression.

| Shortcut                   | Action                                                      |
| -------------------------- | ----------------------------------------------------------- |
| Ctrl/⌘ + N, O, S or W      | New, open, save or close tab                                |
| Ctrl/⌘ + Shift + S         | Save as                                                     |
| Ctrl/⌘ + Enter             | Run selected cell and prerequisites                         |
| Ctrl/⌘ + Shift + Enter     | Run all                                                     |
| Ctrl/⌘ + Z, Shift + Z or Y | Undo or redo a worksheet edit                               |
| Escape                     | Dismiss a dialog or library drawer, or stop the current run |

## Files and limits

- Open version 1.0 UTF-8 `.mtsw` files up to 4 MiB. Opening displays stored outputs. Run only workbooks you trust. A worker limits execution time to 30 seconds. Each run uses a fresh MathTS executor.
- A dot marks unsaved changes, including changed results. **Save as** is under the arrow beside Save. The workbook serializer normalizes YAML. Use a new file to preserve comments, custom fields and original formatting. Workbench checks for changes on disk before overwriting the open file.
- Explicit dependencies determine execution order and invalidation. Stored results include plain values and display text for special objects such as units. Recompute before relying on an old result. The editor supports code, test, data, Markdown, equation and visualization source. View the static report for the formatted document.
- Previews accept a MathTS expression up to 2,048 characters. Rendering is offline, one at a time. A failed preview leaves the source intact. This tool does not import WiseCalc files, install system updates or sync workbooks.

## Verify

```sh
bunx turbo run typecheck test --filter=@danielsimonjr/mathts-workbench
bun run --filter @danielsimonjr/mathts-workbench smoke
```

The first command typechecks and tests the model, host, library, real execution and rendering. The second drives Electron with Playwright in a disposable profile. Linux uses headless Chromium; Windows and macOS launch a native window. The test substitutes file choices and a close prompt, exercises the real bridge and reads the saved workbook and HTML. Set `WORKBENCH_SCREENSHOT` to an absolute PNG path for an initial-window capture.

See the [design and implementation plan](DESIGN.md) and [tracking issue](https://github.com/danielsimonjr/MathTS/issues/3172).
