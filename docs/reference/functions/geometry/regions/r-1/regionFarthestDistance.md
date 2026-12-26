# regionFarthestDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
regionFarthestDistance(region: RegionInput, point: readonly number[]): number
```

**See Also:** [`momentOfInertia`](../m-n/momentOfInertia.md) · [`regionBounds`](regionBounds.md) · [`regionDistanceFunction`](regionDistanceFunction.md) · [`regionEmbeddingDimension`](regionEmbeddingDimension.md) · [`regionMemberFunction`](../r-2/regionMemberFunction.md) · [`regionMoment`](../r-2/regionMoment.md) · [`regionNearestFunction`](../r-2/regionNearestFunction.md) · [`regionQ`](../r-2/regionQ.md)
<!-- END GENERATED -->

Largest distance from a point to a region (Mathematica `RegionFarthestDistance` parity).

## Details

- Unbounded regions report `Infinity`; the farthest point is exact for piecewise-linear and convex curved regions.
- Both region families are accepted.

## Examples

### Basic Examples

```ts
regionFarthestDistance(rectangle([0, 0], [1, 2]), [0, 0]); // => 2.23606797749979
```

## See Also

[`regionDistanceFunction`](regionDistanceFunction.md), [`regionBounds`](regionBounds.md), and [`sphere`](../s/sphere.md).
