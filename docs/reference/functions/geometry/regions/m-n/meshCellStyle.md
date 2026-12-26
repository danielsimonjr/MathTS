# meshCellStyle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-annotations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-annotations.ts)

**Surfaces:** functions export

**Usage**

```ts
meshCellStyle(mesh: DiscreteMeshRegionObject, arg: readonly MeshAnnotationRule<MeshCellStyleSpec>[]): DiscreteMeshRegionObject
meshCellStyle(mesh: DiscreteMeshRegionObject, arg: MeshCellSpec): MeshCellStyleSpec | undefined
meshCellStyle(mesh: DiscreteMeshRegionObject): MeshCellAnnotation<MeshCellStyleSpec>[]
```

**See Also:** [`meshCellHighlight`](meshCellHighlight.md) · [`meshCellLabel`](meshCellLabel.md) · [`meshCellMarker`](meshCellMarker.md) · [`meshCellShapeFunction`](meshCellShapeFunction.md)
<!-- END GENERATED -->

Style properties per mesh cell (Mathematica `MeshCellStyle` parity).

## Details

- Rules `{ cells, value }` attach style properties (SVG/CSS-style names); a named-cell rule merges over a dimension rule.
- Read forms: one cell returns its style (`undefined` without one); no second argument lists every styled cell.

## Examples

### Basic Examples

```ts
const m = arrayMesh([
  [1, 0],
  [0, 1],
]);
const styled = meshCellStyle(m, [{ cells: [2, 0], value: { fill: 'red' } }]);
meshCellStyle(styled, [2, 0]); // => { fill: "red" }
```

## See Also

[`meshCellHighlight`](meshCellHighlight.md), [`meshCellLabel`](meshCellLabel.md), and [`meshPrimitives`](meshPrimitives.md).
