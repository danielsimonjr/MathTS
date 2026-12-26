# regionGaussianCurvature

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-curvature.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-curvature.ts)

**Surfaces:** functions export

**Usage**

```ts
regionGaussianCurvature(region: RegionInput, point: readonly number[]): number
```

**See Also:** [`regionMaxCurvature`](../r-2/regionMaxCurvature.md) · [`regionMeanCurvature`](../r-2/regionMeanCurvature.md) · [`regionMinCurvature`](../r-2/regionMinCurvature.md)
<!-- END GENERATED -->

Gaussian curvature at a region surface point (Mathematica `RegionGaussianCurvature` parity).

## Details

- Evaluates the product of the principal curvatures at the point's projection onto the surface.
- The point must lie on (or project within `1e-6` of) the boundary or surface; otherwise a `RangeError` names the projection gap.
- A unit sphere gives `1` at every surface point.

## Examples

### Basic Examples

```ts
regionGaussianCurvature(sphere([0, 0, 0], 1), [1, 0, 0]); // => 1
```

## See Also

[`regionMeanCurvature`](../r-2/regionMeanCurvature.md), [`sphere`](../s/sphere.md), and [`filledTorus`](../d-f/filledTorus.md).
