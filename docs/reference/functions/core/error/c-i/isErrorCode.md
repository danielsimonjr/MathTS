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

- The guard checks for an exact string match in the error catalog and narrows the value to `ErrorCode` in TypeScript. Matching is case-sensitive.
- Check the `code` field of an exception with this function. To check the exception itself, use `isMathError`.

## Examples

### Basic Examples

```ts
isErrorCode('INDEX_OUT_OF_RANGE'); // => true
isErrorCode('index_out_of_range'); // => false
isErrorCode('NOT_A_CODE'); // => false
isErrorCode(7); // => false
```

### Properties and Relations

```ts
const e = createIndexError(2, 0, 3);
isErrorCode(e.code); // => true
```

## See Also

[`formatErrorMessage`](formatErrorMessage.md) builds the message of a code, and [`isMathError`](isMathError.md) extends the test to a thrown error.
