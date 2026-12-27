# inscribedBall

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/triangles-spheres-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/triangles-spheres-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
inscribedBall(input: readonly (readonly number[])[] | GeometricRegionSpec): BallRegion
```

**See Also:** [`aasTriangle`](../a-b/aasTriangle.md) · [`asaTriangle`](../a-b/asaTriangle.md) · [`canonicalizePolygon`](../c/canonicalizePolygon.md) · [`circleThrough`](../c/circleThrough.md) · [`circumscribedBall`](../c/circumscribedBall.md) · [`circumsphere`](../c/circumsphere.md) · [`collinearPoints`](../c/collinearPoints.md) · [`coplanarPoints`](../c/coplanarPoints.md)
<!-- END GENERATED -->

Largest inscribed ball (Chebyshev center) of a simplex or convex region (Mathematica `InscribedBall` parity).

## Details

- For a `d`-simplex (`m === d + 1` half-spaces) the center and radius are the exact linear-system solution `n_i · c + r = b_i`.
- For a general convex polytope the active-set iteration refines the center; bounded convex region inputs are supported.
- Returns a ball specification with `center` and `radius`.

## Examples

### Basic Examples

```ts
inscribedBall([
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]).radius; // => 0.21132486540518713
```

## See Also

[`insphere`](insphere.md), [`inscribedBall`](inscribedBall.md)-like queries in 2-D ([`circleThrough`](../c/circleThrough.md)), and [`Icosahedron`](Icosahedron.md).
