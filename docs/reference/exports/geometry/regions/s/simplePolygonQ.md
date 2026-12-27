# simplePolygonQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/polygon-polyhedron.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/polygon-polyhedron.ts)

**Surfaces:** functions export

**Usage**

```ts
simplePolygonQ(polygon: PolygonInput): boolean
```

**See Also:** [`outerPolygon`](../o-p/outerPolygon.md) · [`outerPolyhedron`](../o-p/outerPolyhedron.md) · [`polygonCoordinates`](../o-p/polygonCoordinates.md) · [`polyhedronCoordinates`](../o-p/polyhedronCoordinates.md) · [`polyhedronDecomposition`](../o-p/polyhedronDecomposition.md) · [`polyhedronGenus`](../o-p/polyhedronGenus.md) · [`ripleyRassonRegion`](../r-2/ripleyRassonRegion.md) · [`simplePolyhedronQ`](simplePolyhedronQ.md)
<!-- END GENERATED -->

Whether a 2-D polygon ring is simple (Mathematica `SimplePolygonQ` parity).

## Details

- A simple ring has no self-intersections other than consecutive shared edges; the figure-eight ring is not simple.
- Accepts a vertex ring or a polygon region.

## Examples

### Basic Examples

```ts
simplePolygonQ([
  [0, 0],
  [2, 0],
  [2, 1],
  [0, 1],
]); // => true
simplePolygonQ([
  [0, 0],
  [2, 0],
  [0, 2],
  [2, 2],
]); // => false
```

## See Also

[`simplePolyhedronQ`](simplePolyhedronQ.md), [`canonicalizePolygon`](../c/canonicalizePolygon.md), and [`crossingPolygon`](../c/crossingPolygon.md).
