# meshCellCentroid

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-cells.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-cells.ts)

**Surfaces:** functions export

**Usage**

```ts
meshCellCentroid(mesh: MeshInput, sel: MeshCellSpec): number[]
meshCellCentroid(mesh: MeshInput, sel?: MeshCellSelector): number[][]
```

**See Also:** [`maxCellMeasure`](maxCellMeasure.md) · [`meshCellCount`](meshCellCount.md) · [`meshCellIndex`](meshCellIndex.md) · [`meshCellMeasure`](meshCellMeasure.md) · [`meshCellQuality`](meshCellQuality.md) · [`meshCells`](meshCells.md) · [`meshCoordinates`](meshCoordinates.md) · [`meshPrimitives`](meshPrimitives.md)
<!-- END GENERATED -->

Centroids of mesh cells (Mathematica `MeshCellCentroid` property parity).

## Details

- Default selector: every top-dimensional cell; a `[dim, index]` selector answers one cell.
- A single cell returns a point; a broader selector returns a list of points.

## Examples

### Basic Examples

```ts
meshCellCentroid(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1])), [2, 0]); // => [-0.9375, -0.3125, -0.125]
```

## See Also

[`meshCellMeasure`](meshCellMeasure.md), [`meshPrimitives`](meshPrimitives.md), and [`midpoint`](midpoint.md).
