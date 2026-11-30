---
'@danielsimonjr/mathts-compat': patch
'@danielsimonjr/mathts-functions': minor
'@danielsimonjr/mathts-expression': minor
---

Relational compares and statistics parity with mathjs 15.3.0, and live config tolerance (#1788, #1844).

functions: `equal`, `unequal`, `larger`, `largerEq`, `smaller`, `smallerEq`, `compare`, `equalScalar` and `deepEqual` read `relTol` / `absTol` from the active config (`config()` and a `runWithConfig` overlay) on every call. Two numbers or two BigNumbers that are equal within the tolerance now compare as equal in all of them (`larger(1 + 1e-13, 1)` is `false`, `compare(1 + 1e-13, 1)` is `0`). The `compareNatural` factory orders bigints; `mapSlices` of a one-dimensional matrix returns a scalar callback result as it is.

compat: the relational functions and `min`, `max`, `sum`, `prod`, `mean`, `median`, `mode`, `mad`, `variance`, `std`, `cumsum`, `quantileSeq`, `corr` of a `create(all)` instance give the results and the errors of mathjs 15.3.0.

expression: `std(A, dim, normalization)` and `variance(A, dim, normalization)` read the dimension as one-based, like every other form (it was zero-based when a normalization followed).
