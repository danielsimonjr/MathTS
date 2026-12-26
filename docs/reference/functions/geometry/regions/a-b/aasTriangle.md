# aasTriangle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/triangles-spheres-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/triangles-spheres-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
aasTriangle(alpha: number, beta: number, a: number): TriangleRegion
```

**See Also:** [`asaTriangle`](asaTriangle.md) · [`canonicalizePolygon`](../c/canonicalizePolygon.md) · [`circleThrough`](../c/circleThrough.md) · [`circumscribedBall`](../c/circumscribedBall.md) · [`circumsphere`](../c/circumsphere.md) · [`collinearPoints`](../c/collinearPoints.md) · [`coplanarPoints`](../c/coplanarPoints.md) · [`crossingCount`](../c/crossingCount.md)
<!-- END GENERATED -->

Angle-Angle-Side triangle (Mathematica `AAS` parity).

## Details

- Constructs from angles `alpha`, `beta` (radians, `alpha + beta < pi`) and the side `a` opposite the angles' included vertex pair, via the sine rule: `b = a * sin(beta) / sin(alpha)`, `c = a * sin(gamma) / sin(alpha)` with `gamma = pi - alpha - beta`.
- Vertices: `[0, 0]`, `[c, 0]`, `[b * cos(alpha), b * sin(alpha)]`; the area is `0.5 * b * c * sin(alpha)`.
- The result carries `sides` and `angles` alongside the exact measures.

## Examples

### Basic Examples

```ts
aasTriangle(1, 0.5, 2).measure(); // => 1.1366394797720025
```

## See Also

[`asaTriangle`](asaTriangle.md), [`Triangle`](../t-y/Triangle.md), and [`triangleCenter`](../t-y/triangleCenter.md).
