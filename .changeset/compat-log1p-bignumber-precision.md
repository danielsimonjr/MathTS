---
'@danielsimonjr/mathts-compat': patch
'@danielsimonjr/mathts-functions': patch
---

Preserve BigNumber operand precision and constructor ownership for `log1p` across named and configured instances, with a safe `x.plus(1).ln()` fallback for decimal.js operands lacking `.log1p()`.
