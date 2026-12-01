---
'@danielsimonjr/mathts-core': patch
'@danielsimonjr/mathts-functions': minor
'@danielsimonjr/mathts-wasm': patch
---

Complex `asec`, `acsc`, `asech`, `acsch`, `acoth` and `acot` are accurate near their branch points (#1867); `lgamma` is within one ulp and its WASM kernel returns the same bits (#1872); the counting functions of numbers return the correctly rounded value of the exact integer (#1872).

Breaking: `composition` with a number and a bigint or Fraction argument returns a number (before: a BigNumber or a Fraction); `stirlingS2` with a Fraction and a number returns a number (before: a Fraction), and a Fraction with a BigNumber throws (before: a Fraction); `stirlingS2(1e6, 1e6)` is 1 and `stirlingS2(1e9, 2)` Infinity (before: a RangeError); `stirlingS2` of bigints throws a RangeError above 10^6 table cells; the number results of the counting functions change in their last digits where they were not correctly rounded.

Breaking (#1872, follow-up): `divide(bigint, bigint)` returns the exact Fraction (before: the truncated bigint; `floorDivide` is new); `pow(bigint, bigint)` with a negative exponent throws a RangeError (before: a Fraction); `subtract`, `divide` and `pow` of a bigint and a number return a number (before: a Fraction); a Fraction argument of exp, log, sin and the other real transcendental functions returns a number (before: a Complex); `modPow` of three numbers returns a number (before: a bigint); `digitSum` of a bigint returns a bigint; `chineseRemainder` of numbers throws a RangeError when the solution is above 2^53 − 1.
