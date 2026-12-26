# meshCellHighlight

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-annotations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-annotations.ts)

**Surfaces:** functions export

**Usage**

```ts
meshCellHighlight(mesh: DiscreteMeshRegionObject, arg: readonly MeshAnnotationRule<MeshCellStyleSpec | true>[]): DiscreteMeshRegionObject
meshCellHighlight(mesh: DiscreteMeshRegionObject, arg: MeshCellSpec): MeshCellStyleSpec | undefined
meshCellHighlight(mesh: DiscreteMeshRegionObject): MeshCellAnnotation<MeshCellStyleSpec>[]
```

**See Also:** [`meshCellLabel`](meshCellLabel.md) · [`meshCellMarker`](meshCellMarker.md) · [`meshCellShapeFunction`](meshCellShapeFunction.md) · [`meshCellStyle`](meshCellStyle.md)
<!-- END GENERATED -->

Highlight marks per mesh cell (Mathematica `MeshCellHighlight` / `HighlightMesh` parity).

## Details

- The rule value `true` highlights with no extra style; an object gives the highlight style, merged over the cell's `meshCellStyle` when read.
- Read forms: one cell returns its highlight style (`undefined` when not highlighted); no second argument lists every highlighted cell.

## Examples

### Basic Examples

```ts
const m = arrayMesh([
  [1, 0],
  [0, 1],
]);
const hi = meshCellHighlight(m, [{ cells: 2, value: true }]);
meshCellHighlight(hi)[0].value; // => {}
```

## See Also

[`meshCellStyle`](meshCellStyle.md), [`meshCellLabel`](meshCellLabel.md), and [`meshCellMarker`](meshCellMarker.md).
