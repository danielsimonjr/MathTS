# curvature

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/curves.ts)

**Surfaces:** functions export

**Usage**

```ts
curvature(curve: (t: number) => Pt, t: number, h?: number): number
```

**See Also:** [`arcLength`](arcLength.md) · [`catmullRom`](catmullRom.md) · [`closestPair`](closestPair.md) · [`douglasPeucker`](douglasPeucker.md) · [`frechetDistance`](frechetDistance.md) · [`hausdorffDistance`](hausdorffDistance.md) · [`minimumEnclosingCircle`](minimumEnclosingCircle.md)
<!-- END GENERATED -->

Curvature of a parametric plane curve at a parameter value.

## Details

- `curvature(curve, t, h?)` evaluates the curvature formula `|x'y'' − y'x''| / (x'² + y'²)^(3/2)` with derivatives taken by centered differences (default `h = 1e-4`).
- For a circle of radius `r` the curvature is `1/r`; for a straight line it is `0`. The finite-difference step leaves an error of order `h²`, so quote the computed value rather than the ideal.
- Negative curvature is not reported: the formula gives the magnitude only.

## Examples

### Basic Examples

```ts
const parabola = (t) => [t, t * t];
curvature(parabola, 1); // => 0.17888543810598434
```

The ideal value at `t = 1` is `2 / 5^(3/2)`.

### Scope

```ts
const circle = (t) => [Math.cos(t), Math.sin(t)];
curvature(circle, 0); // => 0.9999999972558622
```

The unit circle's curvature is `1` to the method's accuracy.

## See Also

[`arcLength`](arcLength.md) integrates the same curve's speed; [`regionGaussianCurvature`](../../regions/r-1/regionGaussianCurvature.md) (regions) extends curvature to surfaces.
