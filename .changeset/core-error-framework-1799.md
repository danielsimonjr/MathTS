---
'@danielsimonjr/mathts-core': minor
'@danielsimonjr/mathts-functions': patch
---

Unified errors and messages framework (#1799). `core` exports one error hierarchy: the base class `MathError` (`code`, `details`, `cause`), `ArgumentsError` (moved from `functions`), `DimensionError`, `IndexError`, and the new `DomainError`, `NumericError` and `ParseError`, with the message catalog `ErrorCode` / `ERROR_CODES` / `formatErrorMessage` / `isErrorCode` and the guard `isMathError`. Every class has a machine-readable `code`; the message text, constructors, names and own properties of the existing classes are unchanged. `functions` re-exports the `ArgumentsError` of core, so both packages hold one class identity. Breaking: `MathjsError` (on `@danielsimonjr/mathts-core/internal`) and its `isMathjsError` property are removed with no alias; use `MathError` and `isMathError`.
