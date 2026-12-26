# regionNearestFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
regionNearestFunction(region: RegionInput): PointQuery<number[]>
```

**See Also:** [`momentOfInertia`](../m-n/momentOfInertia.md) · [`regionBounds`](../r-1/regionBounds.md) · [`regionDistanceFunction`](../r-1/regionDistanceFunction.md) · [`regionEmbeddingDimension`](../r-1/regionEmbeddingDimension.md) · [`regionFarthestDistance`](../r-1/regionFarthestDistance.md) · [`regionMemberFunction`](regionMemberFunction.md) · [`regionMoment`](regionMoment.md) · [`regionQ`](regionQ.md)
<!-- END GENERATED -->

Reusable nearest-region-point function (Mathematica `RegionNearestFunction` parity).

## Details

- `regionNearestFunction(region)` callable on a point or a list of points (list form returns a point array).
- The empty region throws; the nearest point is exact for piecewise-linear regions, balls, spheres and ellipsoids, and grid-based for implicit regions.

## Examples

### Basic Examples

```ts
const nf = regionNearestFunction(Disk([0, 0], 1));
nf([2, 0]); // => [1, 0]
```

## See Also

[`regionDistanceFunction`](../r-1/regionDistanceFunction.md), [`nearestFunction`](../m-n/nearestFunction.md), and [`nearestMeshCells`](../m-n/nearestMeshCells.md).
