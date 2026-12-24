# addVoid

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
addVoid(gm: PDEGeometry, voidGeom: PDEGeometry | ReadonlyArray<readonly [number, number]>): DiscreteGeometry
```

**See Also:** [`addFace`](addFace.md) · [`addGeometryCell`](addGeometryCell.md) · [`addGeometryVertex`](addGeometryVertex.md) · [`cellEdges`](cellEdges.md) · [`cellFaces`](cellFaces.md) · [`deleteCell`](deleteCell.md) · [`extrude`](../e-f/extrude.md) · [`faceEdges`](../e-f/faceEdges.md)
<!-- END GENERATED -->

Cuts a void into a geometry (MATLAB `addVoid`).

## Details

- `addVoid(gm, voidGeom)` accepts a void `PDEGeometry` or a polygon point list and returns a new geometry where the void's overlap with the existing cells is removed; an overlap of zero leaves the region unchanged.
- The result is the boolean difference: a `0.4 × 0.3` void punched into a `2 × 1` rectangle lowers the area to `1.88`.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
const d = addVoid(g, [
  [0.2, 0.2],
  [0.6, 0.2],
  [0.6, 0.5],
  [0.2, 0.5],
]);
geometryArea(d).toFixed(3); // => '1.880'
```

## See Also

[`geometrySubtract`](../g-l/geometrySubtract.md) is the general boolean difference, and [`addGeometryCell`](addGeometryCell.md).
