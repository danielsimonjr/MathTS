---
'@danielsimonjr/mathts-functions': minor
'@danielsimonjr/mathts-arithmetic': minor
'@danielsimonjr/mathts-matrix': minor
---

Breaking change (#2005). A matrix-package operand now gives a native numeric matrix instead of a boxed result in `concat`, `kron`, `gcd`, `nthRoot`, `lyap`, `sqrtm`, `sylvester` and `pow`. Matrix results of `corr` and `diff` also use native storage. Use dense `shape` or sparse `rows` and `cols` in place of `size()`. Use `toArray()` in place of boxed `valueOf()`. The boolean masks from `isPrime` and `equalText` stay boxed.
