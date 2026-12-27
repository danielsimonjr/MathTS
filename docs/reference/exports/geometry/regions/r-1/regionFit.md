# regionFit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-fit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-fit.ts)

**Surfaces:** functions export

**Usage**

```ts
regionFit(points: readonly (readonly number[])[], shape: RegionFitShape): RegionFitResult
```

<!-- END GENERATED -->

Fit a line, plane, circle, sphere, ellipsoid or cylinder to points (Mathematica `RegionFit` parity).

## Details

- Shapes: `'Line'`, `'InfiniteLine'`, `'InfinitePlane'`, `'Circle'`, `'Sphere'`, `'Ellipsoid'`, `'Cylinder'`.
- The result carries `region` (the fitted region) and `rms`, the root mean square of the orthogonal distances to the shape's line, plane or surface.
- The shape must match the point dimension (a circle needs 2-D points, a sphere at least 2-D).

## Examples

### Basic Examples

```ts
regionFit(
  [
    [0, 0],
    [1, 0],
  ],
  'Line'
).region.kind; // => "Simplex"
```

## See Also

[`ripleyRassonRegion`](../r-2/ripleyRassonRegion.md), [`inscribedBall`](../i-l/inscribedBall.md), and [`circumscribedBall`](../c/circumscribedBall.md).
