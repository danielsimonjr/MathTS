### Changed

- Move the native BigNumber power and trigonometric kernels from `compat/src/native-decimal-{pow,trig}.ts` to `core/src/decimal/{native-pow,native-trig}.ts`, and `integerSqrt` from `functions/src/numbertheory/arithmetic-functions.ts` to `core/src/decimal/integer-sqrt.ts`. core exports them through `@danielsimonjr/mathts-core/internal` only; compat imports them from there, and `functions` re-exports `integerSqrt` unchanged. Public exports and behavior stay unchanged (#2757 PR #14).
