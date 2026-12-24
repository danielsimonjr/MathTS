# cellEdges

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
cellEdges(gm: PDEGeometry, cellID: number | number[]): number[]
```

**See Also:** [`addFace`](addFace.md) · [`addGeometryCell`](addGeometryCell.md) · [`addGeometryVertex`](addGeometryVertex.md) · [`addVoid`](addVoid.md) · [`cellFaces`](cellFaces.md) · [`deleteCell`](deleteCell.md) · [`extrude`](../e-f/extrude.md) · [`faceEdges`](../e-f/faceEdges.md)
<!-- END GENERATED -->

Sorted 1-based edge IDs of one or more cells of a geometry.

## Details

- `cellEdges(gm, cellID)` accepts a single ID (returning one sorted list) or an array of IDs; the IDs are 1-based and a non-positive-integer throws.
- The 2-D faces and the 3-D cells share the same accessor (`cellFaces` is the 3-D face view).

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
cellEdges(g, 1); // => [1, 2, 3, 4]
```

## See Also

[`faceEdges`](../e-f/faceEdges.md) and [`cellFaces`](cellFaces.md).
