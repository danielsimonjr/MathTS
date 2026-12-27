# meshPrimitives

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-cells.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-cells.ts)

**Surfaces:** functions export

**Usage**

```ts
meshPrimitives(mesh: MeshInput, sel: MeshCellSpec): MeshPrimitiveSpec
meshPrimitives(mesh: MeshInput, sel?: MeshCellSelector): MeshPrimitiveSpec[]
```

**See Also:** [`maxCellMeasure`](maxCellMeasure.md) · [`meshCellCentroid`](meshCellCentroid.md) · [`meshCellCount`](meshCellCount.md) · [`meshCellIndex`](meshCellIndex.md) · [`meshCellMeasure`](meshCellMeasure.md) · [`meshCellQuality`](meshCellQuality.md) · [`meshCells`](meshCells.md) · [`meshCoordinates`](meshCoordinates.md)
<!-- END GENERATED -->

Cells as geometric primitives with explicit coordinates (Mathematica `MeshPrimitives` parity).

## Details

- `sel` follows the usual cell selector (default: every top-dimensional cell).
- Each primitive carries the actual vertex coordinates for drawing or export.

## Examples

### Basic Examples

```ts
meshPrimitives(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1])), 2).length; // => 1248
```

## See Also

[`meshCells`](meshCells.md), [`meshCellStyle`](meshCellStyle.md), and [`meshCellCentroid`](meshCellCentroid.md).
