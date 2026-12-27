# asaTriangle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/triangles-spheres-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/triangles-spheres-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
asaTriangle(alpha: number, c: number, beta: number): TriangleRegion
```

**See Also:** [`aasTriangle`](aasTriangle.md) · [`canonicalizePolygon`](../c/canonicalizePolygon.md) · [`circleThrough`](../c/circleThrough.md) · [`circumscribedBall`](../c/circumscribedBall.md) · [`circumsphere`](../c/circumsphere.md) · [`collinearPoints`](../c/collinearPoints.md) · [`coplanarPoints`](../c/coplanarPoints.md) · [`crossingCount`](../c/crossingCount.md)
<!-- END GENERATED -->

Angle-Side-Angle triangle (Mathematica `ASATriangle[alpha, c, beta]` parity).

## Details

- `alpha` and `beta` are the angles in radians at the two ends (`0 < alpha < pi`, `0 < beta`, `alpha + beta < pi`) around the included side `c > 0`.
- By the sine rule `a = c * sin(alpha) / sin(gamma)` and `b = c * sin(beta) / sin(gamma)` with `gamma = pi - alpha - beta`; the vertices are `[0, 0]`, `[c, 0]`, `[b * cos(alpha), b * sin(alpha)]` and the area is `0.5 * b * c * sin(alpha)`.
- The result is a `TriangleRegion` with the base `[0, 0] - [c, 0]`.

## Examples

### Basic Examples

```ts
asaTriangle(Math.PI / 6, 4, Math.PI / 3).measure(); // => 3.464101615137754
```

## See Also

[`aasTriangle`](aasTriangle.md), [`SASTriangle`](../s/SASTriangle.md), and [`sssTriangle`](../s/sssTriangle.md).
