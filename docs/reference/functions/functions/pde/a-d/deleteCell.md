# deleteCell

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
deleteCell(gm: PDEGeometry, cellID: number | number[]): DiscreteGeometry
```

**See Also:** [`addFace`](addFace.md) · [`addGeometryCell`](addGeometryCell.md) · [`addGeometryVertex`](addGeometryVertex.md) · [`addVoid`](addVoid.md) · [`cellEdges`](cellEdges.md) · [`cellFaces`](cellFaces.md) · [`extrude`](../e-f/extrude.md) · [`faceEdges`](../e-f/faceEdges.md)
<!-- END GENERATED -->

Deletes one or more cells (or 2-D faces) from a geometry.

## Details

- `deleteCell(gm, cellID)` accepts a single 1-based ID or an array and returns a new geometry without those cells; the input geometry is never modified.
- Removing the only cell empties the region, which [`geometryArea`](../g-l/geometryArea.md) then reports as `0`.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 3], y: [0, 1] });
geometryArea(deleteCell(g, 1)); // => 0
```

## See Also

[`addGeometryCell`](addGeometryCell.md) adds instead, and [`mergeCells`](../m-n/mergeCells.md) merges.
