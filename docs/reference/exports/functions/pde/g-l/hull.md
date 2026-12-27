# hull

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
hull(gmOrPoints: PDEGeometry | ReadonlyArray<readonly number[]>): DiscreteGeometry
```

**See Also:** [`addFace`](../a-d/addFace.md) · [`addGeometryCell`](../a-d/addGeometryCell.md) · [`addGeometryVertex`](../a-d/addGeometryVertex.md) · [`addVoid`](../a-d/addVoid.md) · [`cellEdges`](../a-d/cellEdges.md) · [`cellFaces`](../a-d/cellFaces.md) · [`deleteCell`](../a-d/deleteCell.md) · [`extrude`](../e-f/extrude.md)
<!-- END GENERATED -->

Convex hull of a geometry or point list, as a new `DiscreteGeometry`.

## Details

- `hull(gmOrPoints)` accepts a `PDEGeometry` or a bare list of 2-D points (`[[x, y], ...]`) and returns the convex hull wrapped in a `DiscreteGeometry`.
- The result loses concave detail by construction; [`geometryArea`](geometryArea.md) on it gives the hull's area.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
hull(g).kind; // => 'DiscreteGeometry'
```

## See Also

[`geometryArea`](geometryArea.md) measures the result, and [`concaveHullMesh`](../../../geometry/regions/c/concaveHullMesh.md) (geometry) is the concave counterpart.
