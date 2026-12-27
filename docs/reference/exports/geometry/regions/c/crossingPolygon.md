# crossingPolygon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/triangles-spheres-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/triangles-spheres-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
crossingPolygon(poly: readonly (readonly number[])[] | PlanarPolygonRegionObject): PlanarPolygonRegionObject
```

**See Also:** [`aasTriangle`](../a-b/aasTriangle.md) · [`asaTriangle`](../a-b/asaTriangle.md) · [`canonicalizePolygon`](canonicalizePolygon.md) · [`circleThrough`](circleThrough.md) · [`circumscribedBall`](circumscribedBall.md) · [`circumsphere`](circumsphere.md) · [`collinearPoints`](collinearPoints.md) · [`coplanarPoints`](coplanarPoints.md)
<!-- END GENERATED -->

Polygon with the even-odd (crossing) fill rule (Mathematica `CrossingPolygon` parity).

## Details

- Produces a polygon region whose membership and area use the even-odd rule, correct for self-intersecting polygons such as a pentagram or figure-eight.
- The measure of a figure-eight (two triangles sharing one vertex) is the even-odd area `2`, while the signed-area convention would report `4`.

## Examples

### Basic Examples

```ts
crossingPolygon([
  [0, 0],
  [2, 0],
  [0, 2],
  [2, 2],
]).measure(); // => 2
```

## See Also

[`Polygon`](../o-p/Polygon.md), [`windingPolygon`](../t-y/windingPolygon.md), and [`crossingCount`](crossingCount.md).
