# isMathError

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/error/messages.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/error/messages.ts)

**Surfaces:** package root

**Usage**

```ts
isMathError(value: unknown): value is MathErrorLike
```

**See Also:** [`formatErrorMessage`](formatErrorMessage.md) · [`isErrorCode`](isErrorCode.md)
<!-- END GENERATED -->

Test whether a value is an error of the MathTS error framework.

## Details

- `isMathError(value)` is `true` when `value` is an `Error` carrying the `isMathError` brand and a catalog `code`, and the type predicate then narrows to `MathErrorLike`.
- `DimensionError` and `IndexError` extend `RangeError` and `ParseError` extends `SyntaxError`, so this guard — not `instanceof` of any single class — is the test that covers the whole hierarchy.
- Every canonical error class holds the brand: `MathError`, `ArgumentsError`, `DimensionError`, `DomainError`, `IndexError`, `NumericError` and `ParseError`.
- A plain `Error` fails the test, and so does a framework error whose `code` is not a catalog code.

## Options

- None.

## Examples

### Basic Examples

```ts
const e = createIndexError(2, 0, 3);
isMathError(e); // => true
```

### Properties & Relations

```ts
isMathError(new Error('plain')); // => false
isMathError('INDEX_OUT_OF_RANGE'); // => false
```

## See Also

[`isErrorCode`](isErrorCode.md) tests the code name, [`formatErrorMessage`](formatErrorMessage.md) builds the message text, and [`createIndexError`](createIndexError.md) constructs one of the branded errors.
