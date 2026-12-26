# maxCellMeasure

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-cells.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-cells.ts)

**Surfaces:** functions export

**Usage**

```ts
maxCellMeasure(mesh: MeshInput, dim?: number): number
```

**See Also:** [`meshCellCentroid`](meshCellCentroid.md) · [`meshCellCount`](meshCellCount.md) · [`meshCellIndex`](meshCellIndex.md) · [`meshCellMeasure`](meshCellMeasure.md) · [`meshCellQuality`](meshCellQuality.md) · [`meshCells`](meshCells.md) · [`meshCoordinates`](meshCoordinates.md) · [`meshPrimitives`](meshPrimitives.md)
<!-- END GENERATED -->

Largest cell measure of a mesh (the quantity `MaxCellMeasure` bounds in Mathematica).

## Details

- `dim` selects the cell dimension (default: the largest dimension).
- A refinement bound is imposed through the `maxCellMeasure` option of `refineMesh` or `remesh`, not by this query.

## Examples

### Basic Examples

```ts
maxCellMeasure(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1])), 2); // => 0.015625
```

## See Also

[`meshCellMeasure`](meshCellMeasure.md), [`refineMesh`](../r-1/refineMesh.md), and [`meshQualityGoal`](meshQualityGoal.md).
