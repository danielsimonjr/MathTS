---
'@danielsimonjr/mathts-functions': minor
---

Native `ceil`, `floor`, `fix`, `nthRoot`, `sign`, `unaryMinus`, `unaryPlus`, `pow` and `log` accept the mathjs signatures they lacked (decimal counts, valueless units, collections of roots, unit operands, negative integer matrix powers, Complex and bigint log bases, collections among the separate values of `variance` and `std`), taken from the mathjs-derived factories with the existing signatures unchanged (#1860). Exact inputs keep exact result types: `ceil`/`floor`/`fix` of a bigint, `bernoulli` of a bigint, Fraction or BigNumber, `nthRoot(collection, BigNumber)`, `pow(unit, BigNumber)`, and `combinations` of bigints or Fractions.
