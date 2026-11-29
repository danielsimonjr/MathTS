---
'@danielsimonjr/mathts-core': minor
'@danielsimonjr/mathts-functions': patch
---

Unified errors and messages framework (#1799). `core` exports one error hierarchy: the base class `MathError` (`code`, `details`, `cause`), `ArgumentsError` (moved from `functions`), `DimensionError`, `IndexError`, and the new `DomainError`, `NumericError` and `ParseError`, with the message catalog `ErrorCode` / `ERROR_CODES` / `formatErrorMessage` / `isErrorCode` and the guard `isMathError`. Every class has a machine-readable `code`; the message text, constructors, names and own properties of the existing classes are unchanged. `functions` re-exports the `ArgumentsError` of core, so both packages hold one class identity. `@danielsimonjr/mathts-core/internal` keeps `MathjsError` as a deprecated alias of `MathError`: an error created through it now has the `name` `MathError` and no `isMathjsError` property.
