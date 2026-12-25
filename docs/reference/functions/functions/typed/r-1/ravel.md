# ravel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/reshaping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/reshaping.ts)

**Surfaces:** functions export

**Usage**

```ts
ravel(a: ArrayManipulationInput, order: ArrayRavelOrder = 'C'): unknown[]
```

**See Also:** [`atleast1d`](../a-2/atleast1d.md) · [`atleast2d`](../a-2/atleast2d.md) · [`atleast3d`](../a-2/atleast3d.md) · [`expandDims`](../e-1/expandDims.md) · [`ipermute`](../i-1/ipermute.md) · [`matrixTranspose`](../m-1/matrixTranspose.md) · [`moveaxis`](../m-1/moveaxis.md) · [`permuteArray`](../p-1/permuteArray.md)
<!-- END GENERATED -->

Flatten to a 1-D array in C (row-major) or F (column-major) order (`numpy.ravel`).

## Details

- `a` — Array input; a scalar wraps as a one-element array.
- `options` — `{ order: 'C' | 'F' | 'A' | 'K' }` picks the read order. Unlike mathjs `flatten`, the order options exist.

## Examples

### Basic Examples

```ts
ravel([
  [1, 2],
  [3, 4],
]); // => [1, 2, 3, 4]
```

## See Also

[[`shiftdim`](../s-1/shiftdim.md)](../s-1/shiftdim.md) manipulates axes, [`expandDims`](../e-1/expandDims.md) adds an axis.
