# addGeometryCell

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
addGeometryCell(gm: PDEGeometry, cellOrGeom: PDEGeometry | { x: [number, number]; y: [number, number]; z?: [number, number] }): DiscreteGeometry
```

**Aliases:** `addCell`

**See Also:** [`addFace`](addFace.md) · [`addGeometryVertex`](addGeometryVertex.md) · [`addVoid`](addVoid.md) · [`cellEdges`](cellEdges.md) · [`cellFaces`](cellFaces.md) · [`deleteCell`](deleteCell.md) · [`extrude`](../e-f/extrude.md) · [`faceEdges`](../e-f/faceEdges.md)
<!-- END GENERATED -->

Adds a cell or an overlapping geometry to a geometry.

## Details

- `addGeometryCell(gm, cellOrGeom)` accepts another `PDEGeometry`, or a bounds record `{ x: [x0, x1], y: [y0, y1], z? }`; the region is added as an additional cell and the two overlap without merging.
- The result is a new `DiscreteGeometry` whose total area (or volume) counts the added region once, with the shared overlap counted twice in [`geometryArea`](../g-l/geometryArea.md) — the cells are separate.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
const d = addGeometryCell(g, { x: [0, 0.5], y: [0, 0.5] });
geometryArea(d); // => 2.25
```

## See Also

[`addFace`](addFace.md), [`addVoid`](addVoid.md), and [`deleteCell`](deleteCell.md).
