# matrixTranspose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/reshaping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/reshaping.ts)

**Surfaces:** functions export

**Usage**

```ts
matrixTranspose(a: ArrayManipulationInput): ArrayManipulationOutput
```

**See Also:** [`atleast1d`](../a-2/atleast1d.md) · [`atleast2d`](../a-2/atleast2d.md) · [`atleast3d`](../a-2/atleast3d.md) · [`expandDims`](../e-1/expandDims.md) · [`ipermute`](../i-1/ipermute.md) · [`moveaxis`](moveaxis.md) · [`permuteArray`](../p-1/permuteArray.md) · [`permuteDims`](../p-1/permuteDims.md)
<!-- END GENERATED -->

The transpose of the last two axes of a matrix or of a stack of matrices.

## Details

- `matrixTranspose(a)` exchanges the last two axes of the input, the NumPy `matrix_transpose` convention: a `(..., m, n)` shape comes back `(..., n, m)`.
- The entries keep their types: numbers, strings, BigIntegers and any other values pass through the swap untouched.
- The input is a nested array, or an object with a `toArray` method. A square `Float64Array` input is not accepted here; take the nested array first.
- A non-array input throws a `TypeError`; fewer than two axes, a ragged shape or a non-rectangular array throws a `RangeError`.

## Examples

### Basic Examples

```ts
matrixTranspose([
  [1, 2],
  [3, 4],
]); // => [[1, 3], [2, 4]]
matrixTranspose([
  [
    [1, 2],
    [3, 4],
  ],
  [
    [5, 6],
    [7, 8],
  ],
]); // => [[[1, 3], [2, 4]], [[5, 7], [6, 8]]]
```

## See Also

[`transposeNestedArray`](../../../matrix/operations/t-u/transposeNestedArray.md) transposes a plain 2-D number array.
