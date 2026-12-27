# meshCellLabel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-annotations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-annotations.ts)

**Surfaces:** functions export

**Usage**

```ts
meshCellLabel(mesh: DiscreteMeshRegionObject, arg: readonly MeshAnnotationRule<MeshCellLabelSpec>[]): DiscreteMeshRegionObject
meshCellLabel(mesh: DiscreteMeshRegionObject, arg: MeshCellSpec): string | number | number[] | undefined
meshCellLabel(mesh: DiscreteMeshRegionObject): MeshCellAnnotation<string | number | number[]>[]
```

**See Also:** [`meshCellHighlight`](meshCellHighlight.md) · [`meshCellMarker`](meshCellMarker.md) · [`meshCellShapeFunction`](meshCellShapeFunction.md) · [`meshCellStyle`](meshCellStyle.md)
<!-- END GENERATED -->

Per-cell label annotations (Mathematica `MeshCellLabel` parity).

## Details

- Three forms: rules `{ cells, value }` return an annotated copy of the mesh; a single `[dim, index]` cell returns its resolved label; omitting the second argument lists every annotated cell.
- Label names `'Index'`, `'Measure'`, `'Centroid'` and `'Quality'` resolve to that property of the cell; other text or numbers pass through.
- A rule for named cells takes precedence over a whole-dimension rule; equally specific rules resolve last-wins.

## Examples

### Basic Examples

```ts
const m = arrayMesh([
  [1, 0],
  [0, 1],
]);
const labeled = meshCellLabel(m, [{ cells: 2, value: 'Index' }]);
meshCellLabel(labeled, [2, 0]); // => [2, 0]
```

### Scope

```ts
const m = arrayMesh([
  [1, 0],
  [0, 1],
]);
const labeled = meshCellLabel(m, [{ cells: 2, value: 'Index' }]);
meshCellLabel(labeled).length; // => 2
```

## See Also

[`meshCellMarker`](meshCellMarker.md), [`meshCellStyle`](meshCellStyle.md), and [`meshCellHighlight`](meshCellHighlight.md).
