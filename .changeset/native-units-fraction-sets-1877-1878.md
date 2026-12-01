---
'@danielsimonjr/mathts-core': minor
'@danielsimonjr/mathts-functions': minor
---

Units, Fraction members, set functions, `zpk2tf` and the matrix predicates (#1877, #1878).

**Breaking (native packages):**

- `Fraction#gcd(other)` and `Fraction#lcm(other)` take the other operand and return a `Fraction` (the gcd / lcm of two rationals). `gcd()` without an argument returned `1n`.
- `Fraction#simplify(eps = 0.001)` returns the fraction with the smallest denominator within `eps`; it returned `this`. A value with no simpler neighbour is still returned as the same instance.
- `Fraction#pow` accepts a Fraction (or string) exponent and then returns `Fraction | null` (`null` when the power is not rational, or for a negative base with a non-integer exponent).
- A native `Unit` result of `multiply` / `divide` / `pow` prints in the unit system's unit for its dimension, preferring an operand's own unit, and no longer depends on the units parsed anywhere else (`2 N * 3 m` is `6 J`). The native `Unit.parse` no longer writes into `Unit.UNIT_SYSTEMS.auto`. The compat class is unchanged.
- `ceil` / `floor` / `fix` / `round` of a unit to digits in a target unit round the exact value and ignore `relTol` / `absTol`.
- `compareText` / `equalText` with a collection operand return a collection (element-wise).
- `zpk2tf` of bigint, Fraction or BigNumber roots returns coefficients of that type instead of Complex values.
- The public `isMatrix` / `isDenseMatrix` / `isSparseMatrix` / `isCollection` of the functions package are true for `@danielsimonjr/mathts-matrix` matrices; `matrixLogm` / `matrixSqrtm` return a matrix in the class of the argument.
