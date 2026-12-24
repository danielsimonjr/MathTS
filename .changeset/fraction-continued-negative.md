---
'@danielsimonjr/mathts-core': patch
---

`Fraction.toContinuedFraction` uses the floor as its first term, so `fromContinuedFraction` returns the same fraction for a negative one.
