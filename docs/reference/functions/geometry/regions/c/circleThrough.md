# circleThrough

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/triangles-spheres-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/triangles-spheres-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
circleThrough(points: readonly (readonly number[])[], centerHint?: readonly number[]): CircleRegion
```

**See Also:** [`aasTriangle`](../a-b/aasTriangle.md) · [`asaTriangle`](../a-b/asaTriangle.md) · [`canonicalizePolygon`](canonicalizePolygon.md) · [`circumscribedBall`](circumscribedBall.md) · [`circumsphere`](circumsphere.md) · [`collinearPoints`](collinearPoints.md) · [`coplanarPoints`](coplanarPoints.md) · [`crossingCount`](crossingCount.md)
<!-- END GENERATED -->

Circle through one, two, or three planar points (Mathematica `CircleThrough` parity).

## Details

- Three points (non-collinear) give the circumcircle; collinear points throw.
- One or two points require `centerHint`: the circle is centered at the hint with radius the distance to the nearest given point.
- Returns a circle specification with `center` and `radius`.

## Examples

### Basic Examples

```ts
circleThrough([
  [0, 0],
  [1, 0],
  [0, 1],
]).radius; // => 0.7071067811865476
circleThrough([
  [0, 0],
  [1, 0],
  [0, 1],
]).center; // => [0.5, 0.5]
```

### Scope

```ts
circleThrough([[1, 0]], [0, 0]).radius; // => 1
```

## See Also

[`circumscribedBall`](circumscribedBall.md), [`circumsphere`](circumsphere.md), and [`Circle`](Circle.md).
