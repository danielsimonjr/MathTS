# meshCellIndex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-cells.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-cells.ts)

**Surfaces:** functions export

**Usage**

```ts
meshCellIndex(mesh: MeshInput, sel: MeshCellSelector | { vertices: readonly number[]; }): MeshCellSpec[]
```

**See Also:** [`maxCellMeasure`](maxCellMeasure.md) · [`meshCellCentroid`](meshCellCentroid.md) · [`meshCellCount`](meshCellCount.md) · [`meshCellMeasure`](meshCellMeasure.md) · [`meshCellQuality`](meshCellQuality.md) · [`meshCells`](meshCells.md) · [`meshCoordinates`](meshCoordinates.md) · [`meshPrimitives`](meshPrimitives.md)
<!-- END GENERATED -->

Cell names `[dimension, index]` matching a selector or a vertex set (Mathematica `MeshCellIndex` parity).

## Details

- `sel` follows the usual cell selector; `{ vertices: [i, j, ...] }` looks a cell up by its vertex indices.
- The result is a (possibly empty) list of cell names.

## Examples

### Basic Examples

```ts
meshCellIndex(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1])), { vertices: [0, 1, 2] }); // => []
```

## See Also

[`meshCells`](meshCells.md), [`meshCellCount`](meshCellCount.md), and [`nearestMeshCells`](nearestMeshCells.md).
