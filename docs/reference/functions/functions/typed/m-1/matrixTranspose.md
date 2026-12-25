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

Transpose the last two axes of an array (`numpy.matrix_transpose`).

## Details

- `x` — 2-D or batched N-D array; leading batch axes stay unchanged.
- 0-D and 1-D inputs throw `RangeError` (unlike mathjs [`transpose`](../../../arithmetic/arith-dispatch/t-v/transpose.md), which supports 1-D/2-D).

## Examples

### Basic Examples

```ts
matrixTranspose([
  [1, 2],
  [3, 4],
]); // => [[1, 3], [2, 4]]
```

## See Also

[[`swapaxes`](../s-3/swapaxes.md)](../s-3/swapaxes.md) exchanges any two axes.
