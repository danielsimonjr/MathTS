# nestedMatrixShape

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/as-packed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/as-packed.ts)

**Surfaces:** package root

**Usage**

```ts
nestedMatrixShape(input: readonly unknown[]): { rows: number; cols: number; }
```

**See Also:** [`decompositionInputToDenseMatrix`](../d/decompositionInputToDenseMatrix.md) · [`decompositionInputToNestedArray`](../d/decompositionInputToNestedArray.md) · [`isPackedMatrixDescriptor`](../i-j/isPackedMatrixDescriptor.md)
<!-- END GENERATED -->

Row and column count of a rectangular nested matrix.

## Details

- Returns `{ rows, cols }` and converts no entry, so a caller can use it for the shape only.
- A 1-D array throws the decomposition input error; a row that is not an array or carries another length than row 0 throws a `TypeError` naming the row (the jagged case).
- An entry that is itself an array is a further dimension: a fully array-valued input is a tensor and throws the `RangeError` with its size, a mixed-depth input the jagged `TypeError`.

## Examples

### Basic Examples

```ts
nestedMatrixShape([
  [1, 2],
  [3, 4],
]); // => { rows: 2, cols: 2 }
(() => {
  try {
    nestedMatrixShape([[1, 2], [3]]);
    return 'ok';
  } catch (e) {
    return e instanceof TypeError;
  }
})(); // => true
```

## See Also

[`decompositionInputToNestedArray`](../d/decompositionInputToNestedArray.md), [`isPackedMatrixDescriptor`](../i-j/isPackedMatrixDescriptor.md).
