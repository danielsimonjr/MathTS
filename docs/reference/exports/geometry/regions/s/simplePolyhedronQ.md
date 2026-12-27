# simplePolyhedronQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/polygon-polyhedron.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/polygon-polyhedron.ts)

**Surfaces:** functions export

**Usage**

```ts
simplePolyhedronQ(polyhedron: PolyhedronInput): boolean
```

**See Also:** [`outerPolygon`](../o-p/outerPolygon.md) · [`outerPolyhedron`](../o-p/outerPolyhedron.md) · [`polygonCoordinates`](../o-p/polygonCoordinates.md) · [`polyhedronCoordinates`](../o-p/polyhedronCoordinates.md) · [`polyhedronDecomposition`](../o-p/polyhedronDecomposition.md) · [`polyhedronGenus`](../o-p/polyhedronGenus.md) · [`ripleyRassonRegion`](../r-2/ripleyRassonRegion.md) · [`simplePolygonQ`](simplePolygonQ.md)
<!-- END GENERATED -->

Whether a closed polyhedron mesh is simple (a topological sphere) (Mathematica `SimplePolyhedronQ` parity).

## Details

- Equivalent to zero genus: the mesh is closed, manifold, and has Euler characteristic `2`.
- Accepts a `PolyhedronRegion` or `{ vertices, faces }`.

## Examples

### Basic Examples

```ts
simplePolyhedronQ(Icosahedron()); // => true
```

## See Also

[`simplePolygonQ`](simplePolygonQ.md), [`polyhedronGenus`](../o-p/polyhedronGenus.md), and [`convexPolyhedronQ`](../c/convexPolyhedronQ.md).
