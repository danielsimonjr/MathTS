---
'@danielsimonjr/mathts-matrix': patch
'@danielsimonjr/mathts-tensor': patch
---

Fix the four #2677 items: a direct `wasmBackend.multiply` uses the same flop gate as `BackendManager.multiply` (rows(A)·cols(A)·cols(B) against `backends.wasm.operationThresholds.multiply`); `BackendManager.selectBackend` returns JS until the WASM module (or GPU device) is ready, using a new `isReady()` on `MatrixBackend`; `matrixPinv` accepts the `DecompositionMatrixInput` types (`number[][]`, `SparseMatrix`, packed descriptors) like `lu`/`qr`; and `Tensor.transpose` returns a strided view that shares `buffer` and keeps permuted `axisLabels`.
