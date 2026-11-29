---
'@danielsimonjr/mathts-compat': patch
'@danielsimonjr/mathts-functions': patch
---

compat: `gcd`, `lcm` and `invmod` dispatch as mathjs 15.3.0 does, on `create(all)` and as named exports. A bigint converts to a number first (`gcd(12n, 8n)` is `4`, not a Fraction or a bigint; a bigint outside the safe-integer range is a `TypeError`), Fraction does not mix with BigNumber (`TypeError`, also for `xgcd` and `invmod` with a Fraction), and the "Too few arguments" / "Unexpected type" messages list the types in the mathjs order. `DenseMatrix.map` / `forEach` no longer rewrite every callback error as `TypeError: Function map cannot apply callback arguments ...`: as in mathjs, only a typed-function callback is wrapped, and the error of a plain callback (and so of `gcd(matrix, 2.5)`, `bitAnd(matrix, 1.5)`, ...) passes unchanged. The mathjs v15.3.0 mocha oracle under `compat/scripts/` redirects every mathjs `src/` import of the pinned tests to the built compat and refuses any other one, so no mathjs module runs in place of compat.

functions: the callback error of `map` / `filter` / `forEach` reads "Function map cannot apply callback arguments ..." (it read "AnyFunction map ..."). The native `gcd`, `lcm`, `xgcd` and `invmod` are unchanged; `factory_compatBridge` gains the mathjs-dispatch `gcd`, `lcm` and `invmod` that compat uses.
