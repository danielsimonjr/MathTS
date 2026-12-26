# polygonCoordinates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/polygon-polyhedron.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/polygon-polyhedron.ts)

**Surfaces:** functions export

**Usage**

```ts
polygonCoordinates(polygon: PolygonInput): number[][]
```

**See Also:** [`outerPolygon`](outerPolygon.md) · [`outerPolyhedron`](outerPolyhedron.md) · [`polyhedronCoordinates`](polyhedronCoordinates.md) · [`polyhedronDecomposition`](polyhedronDecomposition.md) · [`polyhedronGenus`](polyhedronGenus.md) · [`ripleyRassonRegion`](../r-2/ripleyRassonRegion.md) · [`simplePolygonQ`](../s/simplePolygonQ.md) · [`simplePolyhedronQ`](../s/simplePolyhedronQ.md)
<!-- END GENERATED -->

Vertex coordinates of a polygon's canonical rings (Mathematica `PolygonCoordinates` parity).

## Details

- Input may be a raw vertex ring (canonicalized first) or a polygon or rectangle region.
- The result is the ordered outer ring vertex list.

## Examples

### Basic Examples

```ts
polygonCoordinates([
  [1, 2],
  [3, 6],
  [5, 2],
]); // => [[1, 2], [3, 6], [5, 2]]
```

### Scope

```ts
polygonCoordinates(rectangle([1, 2], [3, 4])); // => [[1, 2], [3, 2], [3, 4], [1, 4]]
```

## See Also

[`polyhedronCoordinates`](polyhedronCoordinates.md), [`canonicalizePolygon`](../c/canonicalizePolygon.md), and [`outerPolygon`](outerPolygon.md).
