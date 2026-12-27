# innerPolygon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/triangles-spheres-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/triangles-spheres-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
innerPolygon(poly: readonly (readonly number[])[] | PlanarPolygonRegionObject): PlanarPolygonRegionObject
```

**See Also:** [`aasTriangle`](../a-b/aasTriangle.md) · [`asaTriangle`](../a-b/asaTriangle.md) · [`canonicalizePolygon`](../c/canonicalizePolygon.md) · [`circleThrough`](../c/circleThrough.md) · [`circumscribedBall`](../c/circumscribedBall.md) · [`circumsphere`](../c/circumsphere.md) · [`collinearPoints`](../c/collinearPoints.md) · [`coplanarPoints`](../c/coplanarPoints.md)
<!-- END GENERATED -->

Kernel of a 2-D polygon (Mathematica `InnerPolygon` parity).

## Details

- For a convex polygon the kernel is the polygon itself; a non-convex polygon is clipped against the half-planes of its edges, and the result is the visibility kernel.
- Returns a polygon region specification with exact area and membership.

## Examples

### Basic Examples

```ts
innerPolygon([
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
]).measure(); // => 4
```

### Scope

```ts
innerPolygon([
  [0, 0],
  [2, 0],
  [2, 1],
  [3, 1],
  [2, 2],
  [0, 2],
]).measure(); // => 2
```

## See Also

[`outerPolygon`](../o-p/outerPolygon.md), [`Polygon`](../o-p/Polygon.md), and [`simplePolygonQ`](../s/simplePolygonQ.md).
