# findCell

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
findCell(gm: PDEGeometry, coordinates: readonly number[] | ReadonlyArray<readonly number[]>): number | number[]
```

**See Also:** [`addFace`](../a-d/addFace.md) · [`addGeometryCell`](../a-d/addGeometryCell.md) · [`addGeometryVertex`](../a-d/addGeometryVertex.md) · [`addVoid`](../a-d/addVoid.md) · [`cellEdges`](../a-d/cellEdges.md) · [`cellFaces`](../a-d/cellFaces.md) · [`deleteCell`](../a-d/deleteCell.md) · [`extrude`](extrude.md)
<!-- END GENERATED -->

Locates the cell containing query points.

## Details

- `findCell(gm, coordinates)` returns the 1-based cell ID (3-D) or face ID (2-D) containing each query point — a single number for one point, an array for a list of points.
- A point outside the geometry gives `0`; a non-finite coordinate gives `NaN`.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
findCell(g, [0.5, 0.5]); // => 1
findCell(g, [5, 5]); // => 0
```

## See Also

[`nearestFace`](../m-n/nearestFace.md) and [`nearestEdge`](../m-n/nearestEdge.md).
