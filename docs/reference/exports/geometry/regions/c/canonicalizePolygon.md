# canonicalizePolygon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/triangles-spheres-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/triangles-spheres-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
canonicalizePolygon(poly: readonly (readonly number[])[] | PlanarPolygonRegionObject, tol?: number): PlanarPolygonRegionObject
```

**See Also:** [`aasTriangle`](../a-b/aasTriangle.md) · [`asaTriangle`](../a-b/asaTriangle.md) · [`circleThrough`](circleThrough.md) · [`circumscribedBall`](circumscribedBall.md) · [`circumsphere`](circumsphere.md) · [`collinearPoints`](collinearPoints.md) · [`coplanarPoints`](coplanarPoints.md) · [`crossingCount`](crossingCount.md)
<!-- END GENERATED -->

Put a 2-D polygon into canonical form (Mathematica `CanonicalizePolygon` parity).

## Details

- Removes consecutive duplicate vertices and redundant collinear vertices within `tol` (default `1e-12`).
- Orients the outer boundary counter-clockwise (positive signed area) and any holes clockwise.
- Rotates each ring to begin at its lexicographically smallest vertex.

## Examples

### Basic Examples

```ts
canonicalizePolygon([
  [0, 0],
  [1, 0],
  [1, 1],
]).measure(); // => 0.5
canonicalizePolygon([
  [0, 0],
  [1, 0],
  [1, 1],
]).vertices.length; // => 3
```

## See Also

[`canonicalizeRegion`](canonicalizeRegion.md), [`canonicalizePolyhedron`](canonicalizePolyhedron.md), and [`simplePolygonQ`](../s/simplePolygonQ.md).
