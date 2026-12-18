### Changed

- Removed the remaining `decimal.js` fallback (`NEEDS_REFERENCE`) from `sumDecimal` in `@danielsimonjr/mathts-functions` by natively handling radix literals (with `external` per-step rounding semantics), wide coefficients, extreme exponents, and foreign `Decimal` inputs, and removed the `decimal.js` import from `compat/src/bignumber.ts` (Refs #2416, Refs #1855).
