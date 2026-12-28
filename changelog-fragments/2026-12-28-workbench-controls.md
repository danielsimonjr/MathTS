### Fixed

- Workbench loads local MathTS packages correctly on Windows. Saving keeps keyboard focus, file shortcuts work in inputs, and closing a window cancels the active equation preview even after a second request. Workbook dialogs also handle reserved filenames and window closure safely.
- Workbench processes workbook files in a dedicated worker. A late cancellation no longer replaces the status of a newer run.
- Workbook saves retain existing permissions, protect annotations and preserve non-finite numbers and shared data. Timed CLI runs keep their formatted JSON response.
- Saving a renamed MDZ cell preserves its comments and display settings after a rerun. Workbench distinguishes non-finite values from null when tracking unsaved results and invalidating dependent cells.
