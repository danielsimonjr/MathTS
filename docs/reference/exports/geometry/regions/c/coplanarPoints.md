# coplanarPoints

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/triangles-spheres-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/triangles-spheres-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
coplanarPoints(points: readonly (readonly number[])[], tol?: number): boolean
```

**See Also:** [`aasTriangle`](../a-b/aasTriangle.md) · [`asaTriangle`](../a-b/asaTriangle.md) · [`canonicalizePolygon`](canonicalizePolygon.md) · [`circleThrough`](circleThrough.md) · [`circumscribedBall`](circumscribedBall.md) · [`circumsphere`](circumsphere.md) · [`collinearPoints`](collinearPoints.md) · [`crossingCount`](crossingCount.md)
<!-- END GENERATED -->

Whether a point list lies in one plane (Mathematica `CoplanarPoints` parity).

## Details

- In 3-D with `tol === 0` the exact robust `orient3D` predicate decides; general dimensions test affine rank `<= 2` through modified Gram–Schmidt orthonormalization.
- The tolerance is relative (default `1e-12`); up to four points are trivially coplanar.

## Examples

### Basic Examples

```ts
coplanarPoints([
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [1, 1, 0],
]); // => true
coplanarPoints([
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]); // => false
```

## See Also

[`collinearPoints`](collinearPoints.md), [`infinitePlane`](../i-l/infinitePlane.md), and [`infinitePlane`](../i-l/infinitePlane.md) input checks.
