# formatErrorMessage

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/error/messages.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/error/messages.ts)

**Surfaces:** package root

**Usage**

```ts
formatErrorMessage<C extends ErrorCode>(code: C, params: ErrorMessageParams[C]): string
```

**See Also:** [`isErrorCode`](isErrorCode.md) · [`isMathError`](isMathError.md)
<!-- END GENERATED -->

Build the human-readable message of an error code.

## Details

- `formatErrorMessage(code, params)` fills the template of `code` with `params`; the same call always produces the same text.
- The codes are the 15 members of the catalog: `MATH_ERROR`, `FACTORY_MISSING_DEPENDENCIES`, `ARGUMENTS_COUNT`, `DIMENSION_MISMATCH`, `INDEX_OUT_OF_RANGE`, `DOMAIN_ERROR`, `NUMERIC_ERROR`, `SINGULAR_MATRIX`, `NO_CONVERGENCE`, `NUMERIC_OVERFLOW`, `PRECISION_LOSS`, `PARSE_ERROR`, `UNIT_PARSE`, `UNIT_DIMENSION_MISMATCH` and `UNIT_AMBIGUOUS`.
- The templates of `ARGUMENTS_COUNT`, `DIMENSION_MISMATCH` and `INDEX_OUT_OF_RANGE` reproduce the mathjs 15.3.0 text byte for byte.
- A function name in the params appends ` in function <fn>` for the numeric failures (`SINGULAR_MATRIX`, `NO_CONVERGENCE`, `NUMERIC_OVERFLOW`, `PRECISION_LOSS`).
- Every canonical error class of `core/src/error/` builds its `message` here and exposes the same code as its machine-readable `code` property.

## Options

- None.

## Examples

### Basic Examples

```ts
formatErrorMessage('INDEX_OUT_OF_RANGE', { index: 5, min: 0, max: 3 }); // => 'Index out of range (5 > 2)'
formatErrorMessage('ARGUMENTS_COUNT', { fn: 'add', count: 1, min: 2, max: 3 }); // => 'Wrong number of arguments in function add (1 provided, 2-3 expected)'
```

### Properties & Relations

```ts
formatErrorMessage('MATH_ERROR', { message: 'bad input' }); // => 'bad input'
formatErrorMessage('SINGULAR_MATRIX', { fn: 'inv' }); // => 'Matrix is singular in function inv'
```

## See Also

[`isErrorCode`](isErrorCode.md) tests the code names, and [`isMathError`](isMathError.md) tests a thrown error against the framework brand.
