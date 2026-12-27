# catmullRom

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/curves.ts)

**Surfaces:** functions export

**Usage**

```ts
catmullRom(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number, alpha?: number): Pt
```

**See Also:** [`arcLength`](arcLength.md) · [`closestPair`](closestPair.md) · [`curvature`](curvature.md) · [`douglasPeucker`](douglasPeucker.md) · [`frechetDistance`](frechetDistance.md) · [`hausdorffDistance`](hausdorffDistance.md) · [`minimumEnclosingCircle`](minimumEnclosingCircle.md)
<!-- END GENERATED -->

One segment of a centripetal Catmull–Rom spline.

## Details

- `catmullRom(p0, p1, p2, p3, t)` interpolates between `p1` and `p2` with `t ∈ [0, 1]`, using the centripetal parameterization (`alpha = 0.5` by default).
- `alpha = 0` is the uniform variant, `alpha = 1` the chordal one; the control points `p0` and `p3` shape the tangents at the ends only.
- The result is one `[x, y]` point per call; to draw a full curve, chain the calls over consecutive control quadruples.

## Examples

### Basic Examples

```ts
catmullRom([0, 0], [1, 0], [2, 0], [3, 0], 0.5); // => [1.5, 0]
```

Collinear controls interpolate straight along the knot spacing.

### Scope

```ts
catmullRom([0, 0], [1, 0], [2, 0], [3, 0], 0.5, 0); // => [1.5, 0]
```

The uniform parameterization lands on the same point for straight inputs.

## See Also

[`arcLength`](arcLength.md) and [`curvature`](curvature.md) measure the resulting path; [`kochCurve`](../../regions/i-l/kochCurve.md) and [`hilbertCurve`](../../regions/g-h/hilbertCurve.md) (regions) are the fractal generators.
