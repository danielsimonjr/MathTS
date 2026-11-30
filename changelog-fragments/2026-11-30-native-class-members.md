### Added

- **Native class members of mathjs `Fraction` and the matrices (#1860):** core `Fraction` gains
  `divisible(x)`, `roundTo(multiple)` (a tie rounds away from zero, as fraction.js `roundTo`) and
  `log(base)`, which returns the exact rational logarithm or `null` when it is irrational or
  undefined (`(1).log(b)` is `0`, where fraction.js returns `null`); no integer is factored.
  Matrix-package `DenseMatrix` / `SparseMatrix` gain `toJSON()` (the mathjs layout, CSC for
  sparse), static `fromJSON(json)` and static `diagonal(size, value, k, defaultValue)` for Float64
  data. The functions dense matrix gains `columns()`, and the JSON of a functions matrix carries
  its `datatype` as mathjs writes it (the storage-object constructor reads it back). The mathjs
  members `s` / `n` / `d`, `gt` / `gte` / `lt` / `lte` and `lcm` are recorded in the parity
  harness as their native forms (`sign()`, `numerator`, `denominator`, `greaterThan` ...,
  `lcm(a, b)`).
