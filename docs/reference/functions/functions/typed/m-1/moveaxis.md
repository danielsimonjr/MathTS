# moveaxis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/reshaping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/reshaping.ts)

**Surfaces:** functions export

**Usage**

```ts
moveaxis(a: ArrayManipulationInput, source: number | readonly number[] | NumericTypedArray, destination: number | readonly number[] | NumericTypedArray): ArrayManipulationOutput
```

**See Also:** [`atleast1d`](../a-2/atleast1d.md) · [`atleast2d`](../a-2/atleast2d.md) · [`atleast3d`](../a-2/atleast3d.md) · [`expandDims`](../e-1/expandDims.md) · [`ipermute`](../i-1/ipermute.md) · [`matrixTranspose`](matrixTranspose.md) · [`permuteArray`](../p-1/permuteArray.md) · [`permuteDims`](../p-1/permuteDims.md)
<!-- END GENERATED -->

Move axes to new positions, keeping the relative order of the remaining axes (`numpy.moveaxis`).

## Details

- `a` — Array input.
- `source`, `destination` — Axis positions (or lists) to move and their destinations.

## Examples

### Basic Examples

```ts
moveaxis([[1, 2, 3]], [0], [1]); // => [[1], [2], [3]]
```

## See Also

[[`swapaxes`](../s-3/swapaxes.md)](../s-3/swapaxes.md) exchanges two axes, [[`rollaxis`](../r-2/rollaxis.md)](../r-2/rollaxis.md) rolls one axis back.
