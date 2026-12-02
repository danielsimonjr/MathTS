### Changed

- **Breaking:** Native numeric `setCartesian`, `setDifference`, `setDistinct`, `setIntersect`, `setSymDifference` and `setUnion` now return matrix-package results when the first matrix operand is a matrix-package dense or sparse matrix. Use `rows`, `cols` and `toArray()` to inspect these results. Flat multisets use one column and Cartesian products use two.
