# volume

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-base.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-base.ts)

**Surfaces:** functions export

**Usage**

```ts
volume(target: RegionObject | AlphaShape | AlphaShapeLike | Triangulation | Polyshape | MassPropertyShape): number
```

**See Also:** [`Region`](../r-1/Region.md) · [`RegionDimension`](../r-1/RegionDimension.md) · [`SignedRegionDistance`](../s/SignedRegionDistance.md) · [`isRegionObject`](../i-l/isRegionObject.md) · [`surfaceArea`](../s/surfaceArea.md)
<!-- END GENERATED -->

Volume (intrinsic measure) of a region or shape.

## Details

- For a `RegionObject` this is `region.measure()`; for supported shapes it dispatches through the mass-properties kernel.
- Accepts region objects, `AlphaShape`, `Triangulation`, `Polyshape` and mass-property shape descriptors.
- Use `surfaceArea` for the `(d-1)`-measure of the boundary.

## Examples

### Basic Examples

```ts
volume(Ball([0, 0, 0], 1)); // => 4.188790204786391
volume(
  Triangle([
    [0, 0],
    [1, 0],
    [0, 1],
  ])
); // => 0.5
```

## See Also

[`surfaceArea`](../s/surfaceArea.md), [`regionBounds`](../r-1/regionBounds.md), and [`regionMoment`](../r-2/regionMoment.md).
