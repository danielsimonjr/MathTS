# extrude

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
extrude(gm: PDEGeometry, height: number | readonly [number, number]): DiscreteGeometry
```

**See Also:** [`addFace`](../a-d/addFace.md) · [`addGeometryCell`](../a-d/addGeometryCell.md) · [`addGeometryVertex`](../a-d/addGeometryVertex.md) · [`addVoid`](../a-d/addVoid.md) · [`cellEdges`](../a-d/cellEdges.md) · [`cellFaces`](../a-d/cellFaces.md) · [`deleteCell`](../a-d/deleteCell.md) · [`faceEdges`](faceEdges.md)
<!-- END GENERATED -->

Extrudes a 2-D face by a height into a 3-D prism geometry.

## Details

- `extrude(gm, height)` returns a new `DiscreteGeometry`; `height` may be a number (from `z = 0`) or a `[zMin, zMax]` pair giving the slab explicitly.
- The 2-D faces each become one prism cell whose side walls are the extruded boundary edges, so boundary-condition routing survives the lift.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
geometryVolume(extrude(g, 2)); // => 2
geometryVolume(extrude(g, [1, 3])); // => 2
```

## See Also

[`revolve`](../p-r/revolve.md) sweeps instead of lifting, and [`geometryVolume`](../g-l/geometryVolume.md) measures the result.
