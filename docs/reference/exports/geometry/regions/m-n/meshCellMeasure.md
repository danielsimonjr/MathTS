# meshCellMeasure

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-cells.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-cells.ts)

**Surfaces:** functions export

**Usage**

```ts
meshCellMeasure(mesh: MeshInput, sel: MeshCellSpec): number
meshCellMeasure(mesh: MeshInput, sel?: MeshCellSelector): number[]
```

**See Also:** [`maxCellMeasure`](maxCellMeasure.md) · [`meshCellCentroid`](meshCellCentroid.md) · [`meshCellCount`](meshCellCount.md) · [`meshCellIndex`](meshCellIndex.md) · [`meshCellQuality`](meshCellQuality.md) · [`meshCells`](meshCells.md) · [`meshCoordinates`](meshCoordinates.md) · [`meshPrimitives`](meshPrimitives.md)
<!-- END GENERATED -->

Measure (count, length, area or volume) of mesh cells (Mathematica `MeshCellMeasure` parity).

## Details

- Default selector: every top-dimensional cell; returns a number for one cell, a list for a broader selector.
- Lower-dimensional measures come from the derived or stored cells.

## Examples

### Basic Examples

```ts
meshCellMeasure(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1])), [2, 0]); // => 0.015625
```

## See Also

[`maxCellMeasure`](maxCellMeasure.md), [`meshCellQuality`](meshCellQuality.md), and [`meshCellCount`](meshCellCount.md).
