# nearestMeshCells

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-cells.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-cells.ts)

**Surfaces:** functions export

**Usage**

```ts
nearestMeshCells(mesh: MeshInput, point: readonly number[], dim?: number): MeshCellSpec[]
```

**See Also:** [`maxCellMeasure`](maxCellMeasure.md) · [`meshCellCentroid`](meshCellCentroid.md) · [`meshCellCount`](meshCellCount.md) · [`meshCellIndex`](meshCellIndex.md) · [`meshCellMeasure`](meshCellMeasure.md) · [`meshCellQuality`](meshCellQuality.md) · [`meshCells`](meshCells.md) · [`meshCoordinates`](meshCoordinates.md)
<!-- END GENERATED -->

Mesh cells nearest to a point (Mathematica `NearestMeshCells` parity).

## Details

- `dim` selects the cell dimension (default: the largest dimension); the result lists `[dim, index]` pairs sorted by distance.
- Ties (equidistant cells) all appear; the distance is Euclidean to the cell's pieces.

## Examples

### Basic Examples

```ts
nearestMeshCells(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1])), [0, 0, 0]).length; // => 144
```

## See Also

[`nearestFunction`](nearestFunction.md), [`regionNearestFunction`](../r-2/regionNearestFunction.md), and [`meshCellIndex`](meshCellIndex.md).
