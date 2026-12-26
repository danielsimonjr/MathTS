# regionEmbeddingDimension

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
regionEmbeddingDimension(region: RegionInput): number
```

**See Also:** [`momentOfInertia`](../m-n/momentOfInertia.md) · [`regionBounds`](regionBounds.md) · [`regionDistanceFunction`](regionDistanceFunction.md) · [`regionFarthestDistance`](regionFarthestDistance.md) · [`regionMemberFunction`](../r-2/regionMemberFunction.md) · [`regionMoment`](../r-2/regionMoment.md) · [`regionNearestFunction`](../r-2/regionNearestFunction.md) · [`regionQ`](../r-2/regionQ.md)
<!-- END GENERATED -->

Ambient space dimension of a region (Mathematica `RegionEmbeddingDimension` parity).

## Details

- Returns `region.embeddingDimension` for `RegionObject`s and the `embeddingDimension` of the specification for the spec family.

## Examples

### Basic Examples

```ts
regionEmbeddingDimension(Disk()); // => 2
regionEmbeddingDimension(cuboid([0, 0, 0], [1, 1, 1])); // => 3
```

## See Also

[`RegionDimension`](RegionDimension.md), [`regionQ`](../r-2/regionQ.md), and [`boundaryDiscretizeRegion`](../a-b/boundaryDiscretizeRegion.md).
