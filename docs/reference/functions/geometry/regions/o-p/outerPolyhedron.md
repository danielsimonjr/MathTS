# outerPolyhedron

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/polygon-polyhedron.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/polygon-polyhedron.ts)

**Surfaces:** functions export

**Usage**

```ts
outerPolyhedron(polyhedron: PolyhedronInput): GeometricRegionSpec
```

**See Also:** [`outerPolygon`](outerPolygon.md) · [`polygonCoordinates`](polygonCoordinates.md) · [`polyhedronCoordinates`](polyhedronCoordinates.md) · [`polyhedronDecomposition`](polyhedronDecomposition.md) · [`polyhedronGenus`](polyhedronGenus.md) · [`ripleyRassonRegion`](../r-2/ripleyRassonRegion.md) · [`simplePolygonQ`](../s/simplePolygonQ.md) · [`simplePolyhedronQ`](../s/simplePolyhedronQ.md)
<!-- END GENERATED -->

Outer boundary of a polyhedron region (Mathematica `OuterPolyhedron` parity).

## Details

- Returns the boundary polyhedron specification of a solid polyhedron region.
- Accepts a `PolyhedronRegion` or `{ vertices, faces }`.

## Examples

### Basic Examples

```ts
outerPolyhedron(Icosahedron()).vertices.length; // => 12
```

## See Also

[`innerPolyhedron`](../i-l/innerPolyhedron.md), [`boundaryMesh`](../a-b/boundaryMesh.md), and [`polyhedronCoordinates`](polyhedronCoordinates.md).
