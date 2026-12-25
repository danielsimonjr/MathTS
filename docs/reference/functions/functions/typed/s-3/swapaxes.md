# swapaxes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/reshaping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/reshaping.ts)

**Surfaces:** functions export

**Usage**

```ts
swapaxes(a: ArrayManipulationInput, axis1: number, axis2: number): ArrayManipulationOutput
```

**See Also:** [`atleast1d`](../a-2/atleast1d.md) · [`atleast2d`](../a-2/atleast2d.md) · [`atleast3d`](../a-2/atleast3d.md) · [`expandDims`](../e-1/expandDims.md) · [`ipermute`](../i-1/ipermute.md) · [`matrixTranspose`](../m-1/matrixTranspose.md) · [`moveaxis`](../m-1/moveaxis.md) · [`permuteArray`](../p-1/permuteArray.md)
<!-- END GENERATED -->

Exchange two axes of an array (`numpy.swapaxes`).

## Details

- `a` — Array input.
- `axis1`, `axis2` — 0-based axis positions to interchange.

## Examples

### Basic Examples

```ts
swapaxes(
  [
    [1, 2],
    [3, 4],
  ],
  0,
  1
); // => [[1, 3], [2, 4]]
```

## See Also

[[`moveaxis`](../m-1/moveaxis.md)](../m-1/moveaxis.md) repositions axes without permuting all.
