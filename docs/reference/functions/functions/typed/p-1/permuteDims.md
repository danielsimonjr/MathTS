# permuteDims

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/reshaping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/reshaping.ts)

**Surfaces:** functions export

**Usage**

```ts
permuteDims(a: ArrayManipulationInput, axes?: readonly number[] | NumericTypedArray): ArrayManipulationOutput
```

**See Also:** [`atleast1d`](../a-2/atleast1d.md) · [`atleast2d`](../a-2/atleast2d.md) · [`atleast3d`](../a-2/atleast3d.md) · [`expandDims`](../e-1/expandDims.md) · [`ipermute`](../i-1/ipermute.md) · [`matrixTranspose`](../m-1/matrixTranspose.md) · [`moveaxis`](../m-1/moveaxis.md) · [`permuteArray`](permuteArray.md)
<!-- END GENERATED -->

Permute the axes of an array (`numpy.permute_dims`).

## Details

- `a` — Array input.
- `axes` — 0-based permutation of the axis positions.

## Examples

### Basic Examples

```ts
permuteDims(
  [
    [1, 2],
    [3, 4],
  ],
  [1, 0]
); // => [[1, 3], [2, 4]]
```

## See Also

[`permuteArray`](permuteArray.md) is the MATLAB-spelled variant, [[`swapaxes`](../s-3/swapaxes.md)](../s-3/swapaxes.md) exchanges two axes.
