# meshCellMarker

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-annotations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-annotations.ts)

**Surfaces:** functions export

**Usage**

```ts
meshCellMarker(mesh: DiscreteMeshRegionObject, arg: readonly MeshAnnotationRule<number>[]): DiscreteMeshRegionObject
meshCellMarker(mesh: DiscreteMeshRegionObject, arg: MeshCellSpec): number
meshCellMarker(mesh: DiscreteMeshRegionObject, arg?: number): number[]
```

**See Also:** [`meshCellHighlight`](meshCellHighlight.md) · [`meshCellLabel`](meshCellLabel.md) · [`meshCellShapeFunction`](meshCellShapeFunction.md) · [`meshCellStyle`](meshCellStyle.md)
<!-- END GENERATED -->

Integer markers per mesh cell (Mathematica `MeshCellMarker` parity).

## Details

- Three forms like the other annotation functions: rules `{ cells, value }`, one cell, or a dimension; unmarked cells carry marker `0`.
- Markers are integers; the dimension form (a bare dimension) returns the markers of every cell of that dimension (default: the largest dimension).

## Examples

### Basic Examples

```ts
const m = arrayMesh([
  [1, 0],
  [0, 1],
]);
const marked = meshCellMarker(m, [{ cells: 2, value: 5 }]);
meshCellMarker(marked, 2); // => [5, 5]
```

## See Also

[`meshCellLabel`](meshCellLabel.md), [`meshCellStyle`](meshCellStyle.md), and [`meshCellHighlight`](meshCellHighlight.md).
