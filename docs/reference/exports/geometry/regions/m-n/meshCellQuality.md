# meshCellQuality

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-cells.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-cells.ts)

**Surfaces:** functions export

**Usage**

```ts
meshCellQuality(mesh: MeshInput, sel: MeshCellSpec): number
meshCellQuality(mesh: MeshInput, sel?: MeshCellSelector): number[]
```

**See Also:** [`maxCellMeasure`](maxCellMeasure.md) · [`meshCellCentroid`](meshCellCentroid.md) · [`meshCellCount`](meshCellCount.md) · [`meshCellIndex`](meshCellIndex.md) · [`meshCellMeasure`](meshCellMeasure.md) · [`meshCells`](meshCells.md) · [`meshCoordinates`](meshCoordinates.md) · [`meshPrimitives`](meshPrimitives.md)
<!-- END GENERATED -->

Shape quality of mesh cells in `[0, 1]` (Mathematica `MeshCellQuality` role parity).

## Details

- `1` for a regular cell, `0` for a degenerate one. Points and segments have quality `1`.
- An `n`-gon scores `4 * tan(pi / n) * A / sum(l^2)` (`4 * sqrt(3) * A / sum(l^2)` for a triangle); a tetrahedron `12 * (3V)^(2/3) / sum(l^2)`; a hexahedron its smallest scaled Jacobian.
- Default selector: every top-dimensional cell.

## Examples

### Basic Examples

```ts
meshCellQuality(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1])), [2, 0]); // => 1
```

## See Also

[`meshQualityGoal`](meshQualityGoal.md), [`findMeshDefects`](../d-f/findMeshDefects.md), and [`meshCellMeasure`](meshCellMeasure.md).
