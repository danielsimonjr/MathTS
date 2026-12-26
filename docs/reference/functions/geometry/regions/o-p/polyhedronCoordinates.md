# polyhedronCoordinates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/polygon-polyhedron.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/polygon-polyhedron.ts)

**Surfaces:** functions export

**Usage**

```ts
polyhedronCoordinates(polyhedron: PolyhedronInput): number[][]
```

**See Also:** [`outerPolygon`](outerPolygon.md) · [`outerPolyhedron`](outerPolyhedron.md) · [`polygonCoordinates`](polygonCoordinates.md) · [`polyhedronDecomposition`](polyhedronDecomposition.md) · [`polyhedronGenus`](polyhedronGenus.md) · [`ripleyRassonRegion`](../r-2/ripleyRassonRegion.md) · [`simplePolygonQ`](../s/simplePolygonQ.md) · [`simplePolyhedronQ`](../s/simplePolyhedronQ.md)
<!-- END GENERATED -->

Vertex coordinates of a polyhedron (Mathematica `PolyhedronCoordinates` parity).

## Details

- Accepts a `PolyhedronRegion` or `{ vertices, faces }`; the result is the vertex coordinate list.

## Examples

### Basic Examples

```ts
const P = Polyhedron(
  [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 1, 1],
  ],
  [
    [0, 2, 1],
    [0, 1, 3],
    [0, 3, 2],
    [1, 2, 3],
    [1, 4, 2],
    [2, 4, 3],
    [1, 3, 4],
  ]
);
polyhedronCoordinates(P).length; // => 5
```

## See Also

[`polygonCoordinates`](polygonCoordinates.md), [`canonicalizePolyhedron`](../c/canonicalizePolyhedron.md), and [`outerPolyhedron`](outerPolyhedron.md).
