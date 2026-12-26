# regionQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
regionQ(value: unknown): boolean
```

**See Also:** [`momentOfInertia`](../m-n/momentOfInertia.md) · [`regionBounds`](../r-1/regionBounds.md) · [`regionDistanceFunction`](../r-1/regionDistanceFunction.md) · [`regionEmbeddingDimension`](../r-1/regionEmbeddingDimension.md) · [`regionFarthestDistance`](../r-1/regionFarthestDistance.md) · [`regionMemberFunction`](regionMemberFunction.md) · [`regionMoment`](regionMoment.md) · [`regionNearestFunction`](regionNearestFunction.md)
<!-- END GENERATED -->

Whether a value is a region (Mathematica `RegionQ` parity).

## Details

- Accepts both region families: `RegionObject` constructors (`Disk`, `Ball`, ...) and region specifications (`cuboid`, `ellipsoid`, `csgRegion` results, meshes, ...).
- Any other value is `false`.

## Examples

### Basic Examples

```ts
regionQ(Disk()); // => true
regionQ(cuboid([0, 0, 0], [1, 1, 1])); // => true
regionQ(42); // => false
```

## See Also

[`isRegionObject`](../i-l/isRegionObject.md), [`boundedRegionQ`](../a-b/boundedRegionQ.md), and [`meshRegionQ`](../m-n/meshRegionQ.md).
