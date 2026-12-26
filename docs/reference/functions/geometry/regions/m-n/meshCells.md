# meshCells

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-cells.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-cells.ts)

**Surfaces:** functions export

**Usage**

```ts
meshCells(mesh: MeshInput, sel: MeshCellSpec): number[]
meshCells(mesh: MeshInput, sel?: MeshCellSelector): number[][]
```

**See Also:** [`maxCellMeasure`](maxCellMeasure.md) · [`meshCellCentroid`](meshCellCentroid.md) · [`meshCellCount`](meshCellCount.md) · [`meshCellIndex`](meshCellIndex.md) · [`meshCellMeasure`](meshCellMeasure.md) · [`meshCellQuality`](meshCellQuality.md) · [`meshCoordinates`](meshCoordinates.md) · [`meshPrimitives`](meshPrimitives.md)
<!-- END GENERATED -->

Cells of a mesh as vertex index lists (Mathematica `MeshCells` parity).

## Details

- `sel` is a dimension, `[dim, index]`, `[dim, indices]` or `[dim, 'All']`; the default selects every cell of the largest dimension.
- A single cell returns one index list; any other selector returns a list of index lists.
- Lower-dimensional cells the mesh does not list are derived from its higher cells in order of first use.

## Examples

### Basic Examples

```ts
meshCells(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1])), 2).length; // => 1248
```

### Scope

```ts
meshCells(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1])), [2, 0]); // => [0, 1, 2, 3]
```

## See Also

[`meshCellCount`](meshCellCount.md), [`meshPrimitives`](meshPrimitives.md), and [`meshCellIndex`](meshCellIndex.md).
