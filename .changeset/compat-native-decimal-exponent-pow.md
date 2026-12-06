---
'@danielsimonjr/mathts-compat': patch
---

BigNumber powers with a non-integer exponent whose reduced denominator exceeds 25 (for example 0.37 or -13.123457) now evaluate natively as exp(y ln x) in BigInt fixed point instead of Decimal.js, with results identical to mathjs 15.3.0 (#2416).
