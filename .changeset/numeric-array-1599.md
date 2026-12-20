---
'@danielsimonjr/mathts-functions': patch
---

Fix numeric/array correctness bugs (#1599): `pchip` uses the shape-preserving three-point end slopes of `pchipInterp` and SciPy; native `sort` puts NaN last for ascending and descending numeric data (the mathjs compatibility layer keeps mathjs ordering); `polyval` evaluates arrays, nested arrays, typed arrays and matrices element-wise; `continuedFraction` stops at a remainder within rounding distance of an integer; and `minimizeConstrained` never returns NaN and reports `status` (`'optimal'`, `'infeasible'`, `'max-iterations'`).
