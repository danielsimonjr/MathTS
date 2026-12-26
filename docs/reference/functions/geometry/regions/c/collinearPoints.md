# collinearPoints

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/triangles-spheres-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/triangles-spheres-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
collinearPoints(points: readonly (readonly number[])[], tol?: number): boolean
```

**See Also:** [`aasTriangle`](../a-b/aasTriangle.md) · [`asaTriangle`](../a-b/asaTriangle.md) · [`canonicalizePolygon`](canonicalizePolygon.md) · [`circleThrough`](circleThrough.md) · [`circumscribedBall`](circumscribedBall.md) · [`circumsphere`](circumsphere.md) · [`coplanarPoints`](coplanarPoints.md) · [`crossingCount`](crossingCount.md)
<!-- END GENERATED -->

Whether a point list lies on one line (Mathematica `CollinearPoints` parity).

## Details

- In 2-D with `tol === 0` the exact robust `orient2D` predicate decides; other dimensions use a scale-invariant orthogonal residual against the longest direction vector.
- The tolerance is relative (default `1e-12`).
- One or two points are trivially collinear; a duplicate point does not break collinearity.

## Examples

### Basic Examples

```ts
collinearPoints([
  [0, 0],
  [1, 1],
  [2, 2],
]); // => true
collinearPoints([
  [0, 0],
  [1, 0],
  [2, 1],
]); // => false
```

## See Also

[`coplanarPoints`](coplanarPoints.md), [`canonicalizePolygon`](canonicalizePolygon.md), and [`InfiniteLine`](../i-l/InfiniteLine.md).
