# addFace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
addFace(gm: PDEGeometry, faceSpec: | ReadonlyArray<readonly number[]> | { vertices: ReadonlyArray<readonly number[]>; cells?: number[] }): DiscreteGeometry
```

**See Also:** [`addGeometryCell`](addGeometryCell.md) · [`addGeometryVertex`](addGeometryVertex.md) · [`addVoid`](addVoid.md) · [`cellEdges`](cellEdges.md) · [`cellFaces`](cellFaces.md) · [`deleteCell`](deleteCell.md) · [`extrude`](../e-f/extrude.md) · [`faceEdges`](../e-f/faceEdges.md)
<!-- END GENERATED -->

Adds a face to a geometry from a vertex loop or surface cells.

## Details

- `addFace(gm, faceSpec)` returns a new `DiscreteGeometry` with one more face; `faceSpec` is a loop of `[x, y]` (or `[x, y, z]`) vertices, or `{ vertices, cells? }`.
- A triangle over a unit-square face grows the area by `0.5`, which [`geometryArea`](../g-l/geometryArea.md) measures on the result.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
const d = addFace(g, [
  [0, 0],
  [1, 0],
  [1, 1],
]);
geometryArea(d).toFixed(3); // => '2.500'
```

## See Also

[`addGeometryCell`](addGeometryCell.md) adds a cell, and [`addVoid`](addVoid.md).
