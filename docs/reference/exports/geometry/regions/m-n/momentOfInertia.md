# momentOfInertia

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
momentOfInertia(region: RegionInput, point: readonly number[] | undefined, axis: readonly number[]): number
momentOfInertia(region: RegionInput, point?: readonly number[]): number[][]
```

**See Also:** [`regionBounds`](../r-1/regionBounds.md) · [`regionDistanceFunction`](../r-1/regionDistanceFunction.md) · [`regionEmbeddingDimension`](../r-1/regionEmbeddingDimension.md) · [`regionFarthestDistance`](../r-1/regionFarthestDistance.md) · [`regionMemberFunction`](../r-2/regionMemberFunction.md) · [`regionMoment`](../r-2/regionMoment.md) · [`regionNearestFunction`](../r-2/regionNearestFunction.md) · [`regionQ`](../r-2/regionQ.md)
<!-- END GENERATED -->

Moment of inertia of a region with unit density (Mathematica `MomentOfInertia` parity).

## Details

- `momentOfInertia(region)` is the inertia matrix about the centroid, `momentOfInertia(region, point)` about `point`, and `momentOfInertia(region, point, axis)` the scalar moment about the line through `point` along `axis`.
- The matrix is `integral(|r|^2 I - r r^T)` with `r` measured from the reference point.
- Bounded 2-D and 3-D regions.

## Examples

### Basic Examples

```ts
momentOfInertia(Disk([0, 0], 1))[0][0]; // => 0.7853981633974482
```

### Scope

```ts
momentOfInertia(cuboid([0, 0, 0], [1, 1, 1]))[0][0]; // => 0.16666666666666655
```

## See Also

[`regionMoment`](../r-2/regionMoment.md), [`volume`](../t-y/volume.md), and [`surfaceArea`](../s/surfaceArea.md).
