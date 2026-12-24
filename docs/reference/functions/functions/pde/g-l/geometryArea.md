# geometryArea

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
geometryArea(gm: PDEGeometry, faceID?: number | number[]): number
```

**See Also:** [`addFace`](../a-d/addFace.md) · [`addGeometryCell`](../a-d/addGeometryCell.md) · [`addGeometryVertex`](../a-d/addGeometryVertex.md) · [`addVoid`](../a-d/addVoid.md) · [`cellEdges`](../a-d/cellEdges.md) · [`cellFaces`](../a-d/cellFaces.md) · [`deleteCell`](../a-d/deleteCell.md) · [`extrude`](../e-f/extrude.md)
<!-- END GENERATED -->

Exact total or per-face area of a geometry.

## Details

- `geometryArea(gm, faceID?)` computes the exact total area, or one value per listed 2-D face (1-based, the `faceID` argument accepting a single ID or an array) — the counterpart of MATLAB `area(gm, faceID)`.
- On 3-D geometries the area is the surface area of the boundary, and on analytic 2-D shapes (circles, ellipses) the value is exact rather than a polygon approximation.

## Examples

### Basic Examples

```ts
geometryArea(fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] })); // => 2
geometryArea(fegeometry({ shape: 'circle', radius: 1 })); // => 3.141592653589793
```

### Possible Issues

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
geometryArea(g, 1); // => 2
```

## See Also

[`geometryVolume`](geometryVolume.md) for 3-D, and [`hull`](hull.md).
