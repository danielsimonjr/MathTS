# facesAttachedToEdges

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
facesAttachedToEdges(gm: PDEGeometry, edgeID: number | number[]): number[]
```

**See Also:** [`addFace`](../a-d/addFace.md) · [`addGeometryCell`](../a-d/addGeometryCell.md) · [`addGeometryVertex`](../a-d/addGeometryVertex.md) · [`addVoid`](../a-d/addVoid.md) · [`cellEdges`](../a-d/cellEdges.md) · [`cellFaces`](../a-d/cellFaces.md) · [`deleteCell`](../a-d/deleteCell.md) · [`extrude`](extrude.md)
<!-- END GENERATED -->

Sorted 1-based face IDs attached to one or more edges.

## Details

- `facesAttachedToEdges(gm, edgeID)` accepts a single ID or an array of IDs and returns every face that cites one of the edges as its own boundary.
- On the single face of a 2-D analytic geometry every edge belongs to that face, so the result is constant.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
facesAttachedToEdges(g, 1); // => [1]
```

## See Also

[`faceEdges`](faceEdges.md) is the inverse relation, and [`cellFaces`](../a-d/cellFaces.md).
