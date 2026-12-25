# assertDenseMatrixSize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/types/dense/limits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/types/dense/limits.ts)

**Surfaces:** package root

**Usage**

```ts
assertDenseMatrixSize(rows: number, cols: number): void
```

<!-- END GENERATED -->

Reject matrix dimensions that the dense layout cannot store.

## Details

- Two limits: the dimensions must be finite non-negative integers, and their product must not exceed `DENSE_MATRIX_MAX_ELEMENTS` (100 000 000 elements, about 800 MiB as `Float64Array` doubles).
- The product is compared by division (`cols > MAX / rows`), so a huge pair cannot overflow to `Infinity` and reach the engine's typed-array length check.
- Returns `undefined` (no value) when the call passes; every rejection throws before any allocation.

## Examples

### Basic Examples

```ts
assertDenseMatrixSize(4, 5); // => undefined
(() => {
  try {
    assertDenseMatrixSize(-1, 0);
    return 'ok';
  } catch (e) {
    return e instanceof RangeError;
  }
})(); // => true
```

## See Also

[`isNativeMatrix`](isNativeMatrix.md), [`isPackedMatrixDescriptor`](../../operations/i-j/isPackedMatrixDescriptor.md).
