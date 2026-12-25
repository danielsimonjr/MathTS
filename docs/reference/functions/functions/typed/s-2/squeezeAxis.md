# squeezeAxis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/reshaping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/reshaping.ts)

**Surfaces:** functions export

**Usage**

```ts
squeezeAxis(a: ArrayManipulationInput, axis?: number | readonly number[] | NumericTypedArray): ArrayManipulationOutput
```

**See Also:** [`atleast1d`](../a-2/atleast1d.md) · [`atleast2d`](../a-2/atleast2d.md) · [`atleast3d`](../a-2/atleast3d.md) · [`expandDims`](../e-1/expandDims.md) · [`ipermute`](../i-1/ipermute.md) · [`matrixTranspose`](../m-1/matrixTranspose.md) · [`moveaxis`](../m-1/moveaxis.md) · [`permuteArray`](../p-1/permuteArray.md)
<!-- END GENERATED -->

Remove length-1 axes from an array, with NumPy's strict `axis` validation.

## Details

- `a` — Array input.
- `axis` — Axis or axis list of length-1 axes to remove; a requested axis whose length is not `1` throws `RangeError`.
- The mathjs-compatible `squeeze` stays unchanged; this is the NumPy parameter surface.

## Examples

### Basic Examples

```ts
squeezeAxis([[1], [2]], 1); // => [1, 2]
```

## See Also

[`expandDims`](../e-1/expandDims.md) inserts a length-1 axis, [[`atleast3d`](../a-2/atleast3d.md)](../a-2/atleast3d.md) promotes.
