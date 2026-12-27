# regionBounds

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
regionBounds(region: RegionInput): [number, number][]
```

**See Also:** [`momentOfInertia`](../m-n/momentOfInertia.md) · [`regionDistanceFunction`](regionDistanceFunction.md) · [`regionEmbeddingDimension`](regionEmbeddingDimension.md) · [`regionFarthestDistance`](regionFarthestDistance.md) · [`regionMemberFunction`](../r-2/regionMemberFunction.md) · [`regionMoment`](../r-2/regionMoment.md) · [`regionNearestFunction`](../r-2/regionNearestFunction.md) · [`regionQ`](../r-2/regionQ.md)
<!-- END GENERATED -->

Tight axis-aligned bounds of a region (Mathematica `RegionBounds` parity).

## Details

- Returns `[[min, max], ...]` per axis; unbounded directions give infinite bounds.
- Exact for piecewise-linear regions, balls, spheres, shells and ellipsoids; grid-mesh based (about `1e-3` relative accuracy) for implicit regions and Boolean combinations of curved regions.

## Examples

### Basic Examples

```ts
regionBounds(rectangle([0, 0], [1, 2])); // => [[0, 1], [0, 2]]
```

## See Also

[`geoBounds`](../g-h/geoBounds.md), [`cuboid`](../c/cuboid.md), and [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md).
