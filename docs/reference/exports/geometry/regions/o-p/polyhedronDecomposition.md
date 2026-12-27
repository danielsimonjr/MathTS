# polyhedronDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/polygon-polyhedron.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/polygon-polyhedron.ts)

**Surfaces:** functions export

**Usage**

```ts
polyhedronDecomposition(polyhedron: PolyhedronInput, opts?: PolyhedronDecompositionOptions): SolidPolyhedronRegionObject[]
```

**See Also:** [`outerPolygon`](outerPolygon.md) · [`outerPolyhedron`](outerPolyhedron.md) · [`polygonCoordinates`](polygonCoordinates.md) · [`polyhedronCoordinates`](polyhedronCoordinates.md) · [`polyhedronGenus`](polyhedronGenus.md) · [`ripleyRassonRegion`](../r-2/ripleyRassonRegion.md) · [`simplePolygonQ`](../s/simplePolygonQ.md) · [`simplePolyhedronQ`](../s/simplePolyhedronQ.md)
<!-- END GENERATED -->

Decomposition of a polyhedron into tetrahedra (Mathematica `PolyhedronDecomposition` parity).

## Details

- Partitions the solid into closed tetrahedral pieces with disjoint interiors.
- Accepts a `PolyhedronRegion` or `{ vertices, faces }`.

## Examples

### Basic Examples

```ts
polyhedronDecomposition(Icosahedron()).length; // => 1
```

## See Also

[`polyhedronCoordinates`](polyhedronCoordinates.md), [`triangulateMesh`](../t-y/triangulateMesh.md), and [`convexPolyhedronQ`](../c/convexPolyhedronQ.md).
