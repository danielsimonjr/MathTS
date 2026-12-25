# transposeNestedArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/common.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/common.ts)

**Surfaces:** package root

**Usage**

```ts
transposeNestedArray(A: number[][]): number[][]
```

**See Also:** [`matMul`](../m/matMul.md)
<!-- END GENERATED -->

The transpose of a nested number array.

## Details

- `transposeNestedArray(A)` swaps rows and columns: the entry at `(i, j)` moves to `(j, i)`, so an `m × n` input returns an `n × m` array.
- The name `transposeNestedArray` is the package-root alias of the `transpose` primitive, published beside the typed dispatch `transpose` so no name collides.
- The input must be a rectangular `number[][]`; ragged rows or non-numeric entries are not checked here.

## Examples

### Basic Examples

```ts
transposeNestedArray([
  [1, 2],
  [3, 4],
  [5, 6],
]); // => [[1, 3, 5], [2, 4, 6]]
```

## See Also

[`matMul`](../m/matMul.md) contracts two nested matrices, and [`matrixTranspose`](../../../functions/typed/m-1/matrixTranspose.md) transposes the last two axes of a stack.
