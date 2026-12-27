# geometryFromEdges

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
geometryFromEdges(modelOrDl: GeometryAttachableModel | number[][], dlArg?: number[][]): AnalyticGeometry
```

**See Also:** [`fegeometry`](../e-f/fegeometry.md) · [`geometryFromMesh`](geometryFromMesh.md) · [`importGeometry`](importGeometry.md)
<!-- END GENERATED -->

Creates a 2-D `AnalyticGeometry` from a decomposed geometry matrix.

## Details

- `geometryFromEdges(dl)` or `geometryFromEdges(model, dl)` — with a model, the geometry is attached and still returned; `dl` is the MATLAB decomposed geometry matrix (at least 7 rows), as [`decsg`](../a-d/decsg.md) produces.
- Each `dl` column is one edge segment with its parameter range and the subdomains on the left and right; the result exposes every edge for boundary-condition routing.

## Examples

### Basic Examples

```ts
const dl = decsg([1, 0, 0, 1], 'C1', ['C1']).dl;
const g = geometryFromEdges(dl);
geometryArea(g); // => 3.141592653589793
```

## See Also

[`decsg`](../a-d/decsg.md) produces the matrix, [`geometryFromMesh`](geometryFromMesh.md) is the discrete counterpart, and [`wgeom`](../s-w/wgeom.md) serializes it back.
