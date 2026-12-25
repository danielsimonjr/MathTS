# expandDims

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/reshaping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/reshaping.ts)

**Surfaces:** functions export

**Usage**

```ts
expandDims(a: ArrayManipulationInput, axis: number | readonly number[] | NumericTypedArray): ArrayManipulationOutput
```

**See Also:** [`atleast1d`](../a-2/atleast1d.md) · [`atleast2d`](../a-2/atleast2d.md) · [`atleast3d`](../a-2/atleast3d.md) · [`ipermute`](../i-1/ipermute.md) · [`matrixTranspose`](../m-1/matrixTranspose.md) · [`moveaxis`](../m-1/moveaxis.md) · [`permuteArray`](../p-1/permuteArray.md) · [`permuteDims`](../p-1/permuteDims.md)
<!-- END GENERATED -->

Insert a length-1 axis into an array (`numpy.expand_dims`).

## Details

- `a` — Array input.
- `axis` — 0-based position of the new axis in the result.

## Examples

### Basic Examples

```ts
expandDims([1, 2], 0); // => [[1, 2]]
```

## See Also

[`squeezeAxis`](../s-2/squeezeAxis.md) removes length-1 axes, [[`atleast2d`](../a-2/atleast2d.md)](../a-2/atleast2d.md) promotes to 2-D.
