### Added

- **Native signatures of audit work packages 4 and 5 (#1860):** `conj(Unit)` conjugates the value of a complex-valued unit; `to` converts an Array or Matrix of units, to one target or to a collection of targets (two collections broadcast, a Matrix operand gives a Matrix); `pinv` of a Complex, BigNumber or Fraction scalar is its reciprocal in its own type (0 for 0; the Complex reciprocal is scaled, so `pinv(1e300 + 1e300i)` does not overflow); `multinomial` takes bigint and integer Fraction counts next to numbers and BigNumbers (bigint counts give an exact bigint, Fraction counts a Fraction); `pickRandom(values, { number, weights, elementWise })`; `resolve(Array | Matrix, Object)`; `compile` and `evaluate` of a nested Array or a Matrix of expression strings (each string through the same sandboxed path).

### Fixed

- **`subset` of a sparse matrix with a scalar or a broadcast replacement:** `subset(sparse, index([0, 1], [0, 1]), x)` threw `DimensionError`, because the factory broadcast called the scalar `addScalar` of its scope and silently kept the unbroadcast value. The replacement is now repeated to the index size. A dense matrix gave the right result already.
- **Weighted `pickRandom` never picks a value of weight zero:** the rounding fallback took the last candidate even when its weight was zero.
