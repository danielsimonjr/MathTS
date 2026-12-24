# faceEdges

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
faceEdges(gm: PDEGeometry, faceID: number | number[]): number[]
```

**See Also:** [`addFace`](../a-d/addFace.md) · [`addGeometryCell`](../a-d/addGeometryCell.md) · [`addGeometryVertex`](../a-d/addGeometryVertex.md) · [`addVoid`](../a-d/addVoid.md) · [`cellEdges`](../a-d/cellEdges.md) · [`cellFaces`](../a-d/cellFaces.md) · [`deleteCell`](../a-d/deleteCell.md) · [`extrude`](extrude.md)
<!-- END GENERATED -->

Sorted 1-based edge IDs bounding one or more faces.

## Details

- `faceEdges(gm, faceID)` accepts a single ID or an array of IDs (each must be a positive integer) and returns the sorted bounding edges.
- On a 2-D geometry the single face holds every boundary edge, so the result is the full boundary ring.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
faceEdges(g, 1); // => [1, 2, 3, 4]
```

## See Also

[`cellEdges`](../a-d/cellEdges.md) and [`facesAttachedToEdges`](facesAttachedToEdges.md).
