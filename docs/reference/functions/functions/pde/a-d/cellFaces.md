# cellFaces

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
cellFaces(gm: PDEGeometry, cellID: number | number[]): number[]
```

**See Also:** [`addFace`](addFace.md) · [`addGeometryCell`](addGeometryCell.md) · [`addGeometryVertex`](addGeometryVertex.md) · [`addVoid`](addVoid.md) · [`cellEdges`](cellEdges.md) · [`deleteCell`](deleteCell.md) · [`extrude`](../e-f/extrude.md) · [`faceEdges`](../e-f/faceEdges.md)
<!-- END GENERATED -->

Sorted 1-based face IDs bounding 3-D cell(s).

## Details

- `cellFaces(gm, cellID)` accepts a single ID or an array of IDs (each non-positive-integer throws) and returns the sorted boundary faces of the 3-D cells.
- On a 2-D geometry the cells are the faces, so `cellEdges` is the matching accessor there.

## Examples

### Basic Examples

```ts
const g = multicuboid(1, 1, 1);
cellFaces(g, 1).length; // => 6
```

## See Also

[`faceEdges`](../e-f/faceEdges.md), [`cellEdges`](cellEdges.md), and [`facesAttachedToEdges`](../e-f/facesAttachedToEdges.md).
