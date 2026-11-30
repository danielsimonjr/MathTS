---
'@danielsimonjr/mathts-functions': minor
'@danielsimonjr/mathts-expression': minor
'@danielsimonjr/mathts-compat': patch
---

Breaking (#1860): a matrix literal `[...]` in `evaluate`, `compileExpr`, `parse(...).evaluate`, `parser()` and everything built on them follows `config.matrix`: a dense matrix under the default `'Matrix'`, an Array under `'Array'` (process-wide config or a `runWithConfig` overlay), as in mathjs. Before, `evaluate('[1, 2]')` returned an Array. A function with no Matrix signature (`dct`, `distance2D`, `polyFit`, ...) receives the Array form of a matrix argument from an expression. Expression: a nested literal builds one matrix (its rows stay plain). Functions: `matrix(data, format, datatype)` and `matrix(format, datatype)` set the datatype (a matrix argument keeps its own; a sparse result converts its entries to the datatype, as mathjs does); dense and sparse matrices have `rowList()` and `columnList()` (`columns()` is an alias). Compat: an instance revives AST nodes, `Parser`, `Chain`, `Help` and `ResultSet` with its own classes before the native reviver.
