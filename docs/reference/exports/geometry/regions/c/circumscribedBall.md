# circumscribedBall

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/triangles-spheres-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/triangles-spheres-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
circumscribedBall(input: readonly (readonly number[])[] | GeometricRegionSpec): BallRegion
```

**See Also:** [`aasTriangle`](../a-b/aasTriangle.md) · [`asaTriangle`](../a-b/asaTriangle.md) · [`canonicalizePolygon`](canonicalizePolygon.md) · [`circleThrough`](circleThrough.md) · [`circumsphere`](circumsphere.md) · [`collinearPoints`](collinearPoints.md) · [`coplanarPoints`](coplanarPoints.md) · [`crossingCount`](crossingCount.md)
<!-- END GENERATED -->

Smallest ball through given points (Mathematica `CircumscribedBall` parity).

## Details

- For affinely independent point lists (`k <= d + 1` points) the ball is exact: the simplex circumsphere (midpoint for two points).
- A bounded region input gives the smallest ball bounding the region's boundary samples.
- Returns a ball specification with `center` and `radius`.

## Examples

### Basic Examples

```ts
circumscribedBall([
  [0, 0],
  [2, 0],
]).radius; // => 1
```

### Scope

```ts
circumscribedBall([
  [0, 0],
  [2, 0],
]).center; // => [1, 0]
```

## See Also

[`circleThrough`](circleThrough.md), [`circumsphere`](circumsphere.md), and [`Ball`](../a-b/Ball.md).
