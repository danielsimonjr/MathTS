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

The row and column count of a nested matrix.

## Details

- `nestedMatrixShape(input)` returns `{ rows, cols }` for a rectangular nested array, reading `input[0].length` for `cols` and checking every row against it.
- It converts no entry, so a caller with entries of another type (the typed path of a solver) uses it for the shape alone.
- A 1-D array throws the decomposition input error every reader raises; a row that is not an array or that holds another length than row 0 throws a `TypeError` at that row.
- An array whose entries are themselves arrays is a higher-rank tensor and gets the same rejection as any other reader of the package.

## Examples

### Basic Examples

```ts
nestedMatrixShape([
  [1, 2],
  [3, 4],
]); // => {rows: 2, cols: 2}
```

## See Also

[`decompositionInputToNestedArray`](../d/decompositionInputToNestedArray.md) reads shape and entries in one pass.
