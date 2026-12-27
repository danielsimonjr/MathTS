# ripleyRassonRegion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/polygon-polyhedron.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/polygon-polyhedron.ts)

**Surfaces:** functions export

**Usage**

```ts
ripleyRassonRegion(points: readonly (readonly number[])[]): GeometricRegionSpec
```

**See Also:** [`outerPolygon`](../o-p/outerPolygon.md) · [`outerPolyhedron`](../o-p/outerPolyhedron.md) · [`polygonCoordinates`](../o-p/polygonCoordinates.md) · [`polyhedronCoordinates`](../o-p/polyhedronCoordinates.md) · [`polyhedronDecomposition`](../o-p/polyhedronDecomposition.md) · [`polyhedronGenus`](../o-p/polyhedronGenus.md) · [`simplePolygonQ`](../s/simplePolygonQ.md) · [`simplePolyhedronQ`](../s/simplePolyhedronQ.md)
<!-- END GENERATED -->

Ripley–Rasson estimator region of a point set (Mathematica `RipleyRassonRegion` parity).

## Details

- Estimates the observation window from the convex hull of the points and reflects the hull about its centroid.
- Points whose hull has no interior (all vertices on the hull are degenerate) throw `RangeError`.
- Returns a region specification of the estimated window.

## Examples

### Basic Examples

```ts
ripleyRassonRegion([
  [0, 0],
  [2, 0],
  [1, 2],
  [2, 1],
  [1, 1],
]).kind; // => "polygon"
```

## See Also

[`randomPolygon`](../r-1/randomPolygon.md), [`regionFit`](../r-1/regionFit.md), and [`Polygon`](../o-p/Polygon.md).
