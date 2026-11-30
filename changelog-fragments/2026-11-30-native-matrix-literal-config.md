### Changed

- **Breaking: a matrix literal follows `config.matrix` in the native expression language (#1860):** `[1, 2, 3]` in `evaluate`, `compileExpr`, `parser().evaluate` (and the workbook cells, `ResultSet` entries, function definitions built on them) is a dense matrix under the default `config.matrix: 'Matrix'` and an Array under `'Array'`, for the process-wide config and a `runWithConfig` overlay, as in mathjs 15.3.0; before, it was always an Array (only `parse(expr).evaluate()` gave a matrix). A ragged literal is a `DimensionError` under `'Matrix'`. A function without a Matrix signature (a signal, point, coefficient or adjacency list: `dct`, `distance2D`, `polyFit`, `convolve`, ...) receives the Array form of a matrix argument, so it returns what it returns for an Array; without it, 119 of the namespace functions threw or returned `NaN`/`null` for a matrix. A nested literal builds one matrix instead of one per row. Keep Arrays with `config({ matrix: 'Array' })`. See `docs/migration-guide.md`.

### Added

- **`matrix(data, format, datatype)` sets the datatype (#1860):** the third argument (and the second of `matrix(format, datatype)`) was ignored; a matrix argument now also keeps its datatype across a storage change, and a sparse result converts its entries to the datatype, as in mathjs 15.3.0. A datatype that is not a string is a `TypeError`.
- **`rowList()` and `columnList()` on dense and sparse matrices (#1860):** the 1 x n row matrices and the n x 1 column matrices, with the datatype kept (mathjs `rows()` / `columns()`; the getters `rows` / `cols` stay the counts that core's `isMatrix` reads). `columns()` is an alias of `columnList()` and is new on sparse matrices.

### Fixed

- **compat revives nodes with the instance's classes (#1860):** after the native `reviver` learned the AST nodes, a compat instance revived a native `OperatorNode`; it now uses its own node classes, `Parser`, `Chain`, `Help` and `ResultSet` first, as mathjs 15.3.0 does.
