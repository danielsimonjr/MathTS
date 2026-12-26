# meshCellCount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-cells.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-cells.ts)

**Surfaces:** functions export

**Usage**

```ts
meshCellCount(mesh: MeshInput): number[]
meshCellCount(mesh: MeshInput, dim: number): number
```

**See Also:** [`maxCellMeasure`](maxCellMeasure.md) · [`meshCellCentroid`](meshCellCentroid.md) · [`meshCellIndex`](meshCellIndex.md) · [`meshCellMeasure`](meshCellMeasure.md) · [`meshCellQuality`](meshCellQuality.md) · [`meshCells`](meshCells.md) · [`meshCoordinates`](meshCoordinates.md) · [`meshPrimitives`](meshPrimitives.md)
<!-- END GENERATED -->

Number of cells per dimension (Mathematica `MeshCellCount` parity).

## Details

- Without `dim` the counts of dimensions `0..top` are returned; with `dim`, the count of that dimension.
- Lower-dimensional cells are derived from higher cells when the mesh does not store them.

## Examples

### Basic Examples

```ts
meshCellCount(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1]))); // => [1250, 2496, 1248]
```

## See Also

[`meshCells`](meshCells.md), [`eulerCharacteristic`](../d-f/eulerCharacteristic.md), and [`arrayMesh`](../a-b/arrayMesh.md).
