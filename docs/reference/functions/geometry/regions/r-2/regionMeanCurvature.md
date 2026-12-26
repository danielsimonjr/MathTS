# regionMeanCurvature

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-curvature.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-curvature.ts)

**Surfaces:** functions export

**Usage**

```ts
regionMeanCurvature(region: RegionInput, point: readonly number[]): number
```

**See Also:** [`regionGaussianCurvature`](../r-1/regionGaussianCurvature.md) · [`regionMaxCurvature`](regionMaxCurvature.md) · [`regionMinCurvature`](regionMinCurvature.md)
<!-- END GENERATED -->

Mean curvature at a region surface point (Mathematica `RegionMeanCurvature` parity).

## Details

- Evaluates the average of the principal curvatures at the point's projection onto the surface.
- The point must lie on (or project near) the boundary or surface; otherwise a `RangeError` names the projection gap.

## Examples

### Basic Examples

```ts
regionMeanCurvature(sphere([0, 0, 0], 1), [1, 0, 0]); // => 1
```

## See Also

[`regionGaussianCurvature`](../r-1/regionGaussianCurvature.md), [`regionMaxCurvature`](regionMaxCurvature.md), and [`regionMinCurvature`](regionMinCurvature.md).
