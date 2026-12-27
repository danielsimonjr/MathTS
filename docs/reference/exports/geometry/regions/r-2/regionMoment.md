# regionMoment

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
regionMoment(region: RegionInput, powers: readonly number[]): number
```

**See Also:** [`momentOfInertia`](../m-n/momentOfInertia.md) · [`regionBounds`](../r-1/regionBounds.md) · [`regionDistanceFunction`](../r-1/regionDistanceFunction.md) · [`regionEmbeddingDimension`](../r-1/regionEmbeddingDimension.md) · [`regionFarthestDistance`](../r-1/regionFarthestDistance.md) · [`regionMemberFunction`](regionMemberFunction.md) · [`regionNearestFunction`](regionNearestFunction.md) · [`regionQ`](regionQ.md)
<!-- END GENERATED -->

Polynomial moment over a region (Mathematica `RegionMoment` parity).

## Details

- `regionMoment(region, powers)` integrates `x1^k1 * ... * xd^kd` over the region with unit density.
- Closed forms for piecewise-linear regions, balls, spheres and ellipsoids, Gauss–Legendre charts for other curved kinds, and a grid mesh for implicit regions and Boolean combinations of curved kind.
- powers are non-negative integer exponents, one per coordinate.

## Examples

### Basic Examples

```ts
regionMoment(rectangle([0, 0], [1, 2]), [0, 0]); // => 2
```

### Scope

```ts
regionMoment(cuboid([0, 0, 0], [1, 1, 2]), [0, 0, 0]); // => 1.9999999999999998
```

## See Also

[`momentOfInertia`](../m-n/momentOfInertia.md), [`volume`](../t-y/volume.md), and [`regionBounds`](../r-1/regionBounds.md).
