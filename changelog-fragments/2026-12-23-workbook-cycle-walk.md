### Fixed

- **Workbook cycle detection:** `detectCycles`, `importWorkbook`, and `runReport` walk dependency rings with an explicit stack, so a long cycle is reported instead of overflowing the call stack.
