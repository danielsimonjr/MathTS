### Changed

- Workbook and Workbench load rendering and evaluation modules on demand and reuse unchanged previews and document data. Saving an edited document preserves source edits and checks for changes on disk.
- Typed dispatch, expression compilation, unit conversions and exact fraction arithmetic do less repeated work. Compiled expressions still read the current bindings, and typed functions expose their signature metadata at creation.
- Matrix and tensor operations use blocked multiplication, flat SVD storage and sparse row traversal. Numerical rank can now certify full row rank with a shifted Cholesky factorization before trying pivoted QR or SVD.
- Statistical functions use specialized scalar quantiles and selection. Signal transforms combine FFT stages while preserving worker rounding order. Symbolic simplification reuses parsed rules within compatible numeric configurations.
- The WebAssembly backend accelerates matrix multiplication, decompositions, sorting and array operations. Sparse matrix-vector multiplication preserves the order of each row's sum.
