---
'@danielsimonjr/mathts-core': minor
'@danielsimonjr/mathts-expression': minor
'@danielsimonjr/mathts-functions': minor
'@danielsimonjr/mathts-matrix': minor
'@danielsimonjr/mathts-compat': patch
---

Native packages adopt the error framework (#1799). Breaking for native callers that test the class or the `name` of an error: the expression parser throws `ParseError` (a `SyntaxError` with `offset`, `char`, `line`, `column`, `expression`; `name` is `'ParseError'`), singular-matrix and non-convergence failures throw `NumericError` (codes `SINGULAR_MATRIX`, `NO_CONVERGENCE`, `NUMERIC_OVERFLOW`) and domain failures such as `factorial(-1)` throw `DomainError` (code `DOMAIN_ERROR`), where they threw a plain `SyntaxError` or `Error`. The message text of every site is unchanged; catch by `isMathError(error)` and `error.code`. `core`: the structured form of `DomainError` and `NumericError` takes an optional `message`. `compat` is unchanged for its callers: the new module `error-mapping.ts` turns the native classes back into the plain `SyntaxError` / `Error` of mathjs 15.3.0 at the compat boundaries.
