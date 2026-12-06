---
'@danielsimonjr/mathts-functions': patch
'@danielsimonjr/mathts-compat': patch
---

`BigNumber.sum` (compat) reproduces decimal.js word truncation for wide alignments natively, reads decimal literals beyond custom exponent bounds natively, and sends sums with a nonzero radix literal to decimal.js, whose per-step rounding they trigger (#2416).
