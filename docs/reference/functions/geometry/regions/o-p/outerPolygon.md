# outerPolygon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/polygon-polyhedron.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/polygon-polyhedron.ts)

**Surfaces:** functions export

**Usage**

```ts
outerPolygon(polygon: PolygonInput): GeometricRegionSpec
```

**See Also:** [`outerPolyhedron`](outerPolyhedron.md) · [`polygonCoordinates`](polygonCoordinates.md) · [`polyhedronCoordinates`](polyhedronCoordinates.md) · [`polyhedronDecomposition`](polyhedronDecomposition.md) · [`polyhedronGenus`](polyhedronGenus.md) · [`ripleyRassonRegion`](../r-2/ripleyRassonRegion.md) · [`simplePolygonQ`](../s/simplePolygonQ.md) · [`simplePolyhedronQ`](../s/simplePolyhedronQ.md)
<!-- END GENERATED -->

Outer boundary polygon of a region (Mathematica `OuterPolygon` parity).

## Details

- Reduces a polygonal region to its outer boundary ring, dropping holes and inner rings.
- Accepts a vertex ring or a polygon region; the result is a polygon region specification.

## Examples

### Basic Examples

```ts
outerPolygon([
  [0, 0],
  [4, 0],
  [4, 4],
  [2, 4],
  [2, 2],
  [0, 2],
]).measure(); // => 12
```

### Scope

```ts
outerPolygon([
  [0, 0],
  [2, 0],
  [1, 1],
]).measure(); // => 1
```

## See Also

[`innerPolygon`](../i-l/innerPolygon.md), [`polygonCoordinates`](polygonCoordinates.md), and [`simplePolygonQ`](../s/simplePolygonQ.md).
