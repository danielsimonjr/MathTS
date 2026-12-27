# regionMaxCurvature

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-curvature.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-curvature.ts)

**Surfaces:** functions export

**Usage**

```ts
regionMaxCurvature(region: RegionInput, point: readonly number[]): number
```

**See Also:** [`regionGaussianCurvature`](../r-1/regionGaussianCurvature.md) · [`regionMeanCurvature`](regionMeanCurvature.md) · [`regionMinCurvature`](regionMinCurvature.md)
<!-- END GENERATED -->

Largest principal curvature at a region surface point (Mathematica counterpart of the curvature queries).

## Details

- Evaluates the largest principal curvature at the point's projection onto the surface.
- The point must lie on (or project near) the boundary or surface; otherwise a `RangeError` names the projection gap.

## Examples

### Basic Examples

```ts
regionMaxCurvature(sphere([0, 0, 0], 1), [1, 0, 0]); // => 1
```

## See Also

[`regionMinCurvature`](regionMinCurvature.md), [`regionMeanCurvature`](regionMeanCurvature.md), and [`regionGaussianCurvature`](../r-1/regionGaussianCurvature.md).
