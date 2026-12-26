# meshCoordinates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-cells.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-cells.ts)

**Surfaces:** functions export

**Usage**

```ts
meshCoordinates(mesh: MeshInput): number[][]
```

**See Also:** [`maxCellMeasure`](maxCellMeasure.md) · [`meshCellCentroid`](meshCellCentroid.md) · [`meshCellCount`](meshCellCount.md) · [`meshCellIndex`](meshCellIndex.md) · [`meshCellMeasure`](meshCellMeasure.md) · [`meshCellQuality`](meshCellQuality.md) · [`meshCells`](meshCells.md) · [`meshPrimitives`](meshPrimitives.md)
<!-- END GENERATED -->

Vertex coordinates of a mesh (Mathematica `MeshCoordinates` parity).

## Details

- Returns the mesh's point table; the row count equals the first `meshCellCount` entry.

## Examples

### Basic Examples

```ts
meshCoordinates(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1]))).length; // => 1250
```

## See Also

[`meshCells`](meshCells.md), [`meshPrimitives`](meshPrimitives.md), and [`triangulateMesh`](../t-y/triangulateMesh.md).
