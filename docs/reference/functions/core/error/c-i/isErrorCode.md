# isErrorCode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/error/messages.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/error/messages.ts)

**Surfaces:** package root

**Usage**

```ts
isErrorCode(value: unknown): value is ErrorCode
```

**See Also:** [`formatErrorMessage`](formatErrorMessage.md) · [`isMathError`](isMathError.md)
<!-- END GENERATED -->

Test whether a value is an error code.

## Details

- `isErrorCode(value)` is `true` exactly when `value` is one of the 15 catalog codes, and the TypeScript type predicate then narrows to `ErrorCode`.
- The catalog is fixed: the code names `MATH_ERROR`, `FACTORY_MISSING_DEPENDENCIES`, `ARGUMENTS_COUNT`, `DIMENSION_MISMATCH`, `INDEX_OUT_OF_RANGE`, `DOMAIN_ERROR`, `NUMERIC_ERROR`, `SINGULAR_MATRIX`, `NO_CONVERGENCE`, `NUMERIC_OVERFLOW`, `PRECISION_LOSS`, `PARSE_ERROR`, `UNIT_PARSE`, `UNIT_DIMENSION_MISMATCH` and `UNIT_AMBIGUOUS`.
- A non-string value fails, and an unknown string fails; `isErrorCode` is the guard the other checks build on.

## Options

- None.

## Examples

### Basic Examples

```ts
isErrorCode('INDEX_OUT_OF_RANGE'); // => true
isErrorCode('NOT_A_CODE'); // => false
isErrorCode(7); // => false
```

### Properties & Relations

```ts
const e = createIndexError(2, 0, 3);
isErrorCode(e.code); // => true
```

## See Also

[`formatErrorMessage`](formatErrorMessage.md) builds the message of a code, and [`isMathError`](isMathError.md) extends the test to a thrown error.
