---
'@danielsimonjr/mathts-compat': patch
---

Match mathjs 15.3.0 `distance` and `intersect` on the compat instance, in the expression parser and as named exports (#1792): the mathjs square-and-sum order for `distance`; row/column vectors, mixed Matrix/Array arguments, the parallel-plane result, the configured `relTol` / `absTol` and `bigint` / `Fraction` coordinates for `intersect`; and the mathjs `actual:` label in wrong-type errors. The native functions are unchanged.
