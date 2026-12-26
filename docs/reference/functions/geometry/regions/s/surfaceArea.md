# surfaceArea

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-base.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-base.ts)

**Surfaces:** functions export

**Usage**

```ts
surfaceArea(target: RegionObject | AlphaShape | AlphaShapeLike | Triangulation | Polyshape | MassPropertyShape): number
```

**See Also:** [`Region`](../r-1/Region.md) · [`RegionDimension`](../r-1/RegionDimension.md) · [`SignedRegionDistance`](SignedRegionDistance.md) · [`isRegionObject`](../i-l/isRegionObject.md) · [`volume`](../t-y/volume.md)
<!-- END GENERATED -->

Surface area (boundary measure) of a region or shape.

## Details

- For a `RegionObject` this is `region.boundaryMeasure()`; for supported shapes it dispatches through the mass-properties kernel.
- Accepts region objects, `AlphaShape`, `Triangulation`, `Polyshape` and mass-property shape descriptors.
- Use `volume` for the intrinsic measure of a solid.

## Examples

### Basic Examples

```ts
surfaceArea(Ball([0, 0, 0], 1)); // => 12.566370614359174
surfaceArea(Disk()); // => 3.141592653589793
```

## See Also

[`volume`](../t-y/volume.md), [`regionBounds`](../r-1/regionBounds.md), and [`boundaryMesh`](../a-b/boundaryMesh.md).
