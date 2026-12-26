# regionDistanceFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
regionDistanceFunction(region: RegionInput): PointQuery<number>
```

**See Also:** [`momentOfInertia`](../m-n/momentOfInertia.md) · [`regionBounds`](regionBounds.md) · [`regionEmbeddingDimension`](regionEmbeddingDimension.md) · [`regionFarthestDistance`](regionFarthestDistance.md) · [`regionMemberFunction`](../r-2/regionMemberFunction.md) · [`regionMoment`](../r-2/regionMoment.md) · [`regionNearestFunction`](../r-2/regionNearestFunction.md) · [`regionQ`](../r-2/regionQ.md)
<!-- END GENERATED -->

Reusable distance-to-region function (Mathematica `RegionDistanceFunction` parity).

## Details

- The result is callable on one point or on a list of points (list form returns a number array).
- The empty region throws `RangeError` (`the empty region has no nearest point`); both region families are accepted.

## Examples

### Basic Examples

```ts
const df = regionDistanceFunction(Disk([0, 0], 1));
df([2, 0]); // => 1
```

## See Also

[`regionNearestFunction`](../r-2/regionNearestFunction.md), [`regionFarthestDistance`](regionFarthestDistance.md), and [`SignedRegionDistance`](../s/SignedRegionDistance.md).
