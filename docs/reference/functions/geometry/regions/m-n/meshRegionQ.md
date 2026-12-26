# meshRegionQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-cells.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-cells.ts)

**Surfaces:** functions export

**Usage**

```ts
meshRegionQ(value: unknown): boolean
```

**See Also:** [`maxCellMeasure`](maxCellMeasure.md) · [`meshCellCentroid`](meshCellCentroid.md) · [`meshCellCount`](meshCellCount.md) · [`meshCellIndex`](meshCellIndex.md) · [`meshCellMeasure`](meshCellMeasure.md) · [`meshCellQuality`](meshCellQuality.md) · [`meshCells`](meshCells.md) · [`meshCoordinates`](meshCoordinates.md)
<!-- END GENERATED -->

Whether a value is a mesh region (Mathematica `MeshRegionQ` parity).

## Details

- Recognition covers the mesh family: `discretizeRegion`, `boundaryDiscretizeRegion`, `arrayMesh`, fractal meshes and boundary meshes.
- A `RegionObject` from the primitives family is not a mesh region and yields `false`.

## Examples

### Basic Examples

```ts
meshRegionQ(
  arrayMesh([
    [1, 0],
    [0, 1],
  ])
); // => true
meshRegionQ(Disk()); // => false
```

## See Also

[`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md), [`regionQ`](../r-2/regionQ.md), and [`discretizeRegion`](../d-f/discretizeRegion.md).
