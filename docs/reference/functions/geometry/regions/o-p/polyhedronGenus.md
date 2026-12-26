# polyhedronGenus

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/polygon-polyhedron.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/polygon-polyhedron.ts)

**Surfaces:** functions export

**Usage**

```ts
polyhedronGenus(polyhedron: PolyhedronInput): number
```

**See Also:** [`outerPolygon`](outerPolygon.md) · [`outerPolyhedron`](outerPolyhedron.md) · [`polygonCoordinates`](polygonCoordinates.md) · [`polyhedronCoordinates`](polyhedronCoordinates.md) · [`polyhedronDecomposition`](polyhedronDecomposition.md) · [`ripleyRassonRegion`](../r-2/ripleyRassonRegion.md) · [`simplePolygonQ`](../s/simplePolygonQ.md) · [`simplePolyhedronQ`](../s/simplePolyhedronQ.md)
<!-- END GENERATED -->

Genus of a closed polyhedron surface (Mathematica `PolyhedronGenus` parity).

## Details

- The genus counts handles: `0` for a topological sphere (all Platonic solids), `1` for a torus-shaped surface.
- Computed from the Euler characteristic of the closed mesh.

## Examples

### Basic Examples

```ts
polyhedronGenus(Icosahedron()); // => 0
```

## See Also

[`eulerCharacteristic`](../d-f/eulerCharacteristic.md), [`simplePolyhedronQ`](../s/simplePolyhedronQ.md), and [`torus`](../t-y/torus.md).
