### Fixed

- **`@danielsimonjr/mathts-compat` `log1p` BigNumber precision and ownership (#2620):** Added `log1p` to `DECIMAL_JS_OPERAND_NAMES` so cross-instance `BigNumber` calls (`log1p(x)` and `log1p(x, base)`) preserve operand constructor precision and ownership, and guarded `x.log1p()` in `functions/src/arithmetic/log1p.ts` with `x.plus(1).ln()` for `decimal.js` `Decimal` operands that do not define `.log1p()`.
