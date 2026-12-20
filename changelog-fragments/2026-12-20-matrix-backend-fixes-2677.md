### Fixed

- **Matrix WASM multiply gate (#2677):** a direct `wasmBackend.multiply` gates on flops (`rows(A)·cols(A)·cols(B)`) against `backends.wasm.operationThresholds.multiply` (13,824), the same gate as `BackendManager.multiply`, instead of `minElements` (100) on the input element count. `minElements` stays on `WASMBackendConfig` for API stability.
- **Backend selection before initialize (#2677):** `BackendManager.selectBackend` returns the JS backend until the selected backend is ready (WASM module loaded, GPU device initialized), including for a preferred backend. `MatrixBackend` gains `isReady()`.
- **`matrixPinv` input type (#2677):** `matrixPinv` accepts `DecompositionMatrixInput` (`number[][]`, `SparseMatrix`, boxed matrix, square `Float64Array`, `{ data, rows, cols }`) like `lu` and `qr`, and still returns a `DenseMatrix`.
- **`Tensor.transpose` view (#2677):** `Tensor.transpose` returns a zero-copy strided view that shares `buffer` with its source, including for non-contiguous sources, and permutes `axisLabels` with the axes.
