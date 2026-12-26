# regionMemberFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
regionMemberFunction(region: RegionInput): PointQuery<boolean>
```

**See Also:** [`momentOfInertia`](../m-n/momentOfInertia.md) · [`regionBounds`](../r-1/regionBounds.md) · [`regionDistanceFunction`](../r-1/regionDistanceFunction.md) · [`regionEmbeddingDimension`](../r-1/regionEmbeddingDimension.md) · [`regionFarthestDistance`](../r-1/regionFarthestDistance.md) · [`regionMoment`](regionMoment.md) · [`regionNearestFunction`](regionNearestFunction.md) · [`regionQ`](regionQ.md)
<!-- END GENERATED -->

Reusable membership predicate over a region (Mathematica `RegionMember` parity).

## Details

- `regionMemberFunction(region)` returns a function callable on one point or on a list of points (returning a boolean array).
- Membership is exact wherever the region kind supports it; both region families are accepted.

## Examples

### Basic Examples

```ts
const mf = regionMemberFunction(rectangle([0, 0], [1, 2]));
mf([0.5, 1]); // => true
```

### Scope

```ts
const mf = regionMemberFunction(rectangle([0, 0], [1, 2]));
mf([
  [0.5, 1],
  [2, 1],
]); // => [true, false]
```

## See Also

[`regionQ`](regionQ.md), [`regionDistanceFunction`](../r-1/regionDistanceFunction.md), and [`BooleanRegion`](../a-b/BooleanRegion.md).
