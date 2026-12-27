# meshCellShapeFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-annotations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-annotations.ts)

**Surfaces:** functions export

**Usage**

```ts
meshCellShapeFunction<R>(mesh: DiscreteMeshRegionObject, arg: readonly { cells: MeshCellSelector; value: MeshCellShape<R>; }[]): DiscreteMeshRegionObject
meshCellShapeFunction(mesh: DiscreteMeshRegionObject, arg: MeshCellSpec): unknown
meshCellShapeFunction(mesh: DiscreteMeshRegionObject, arg?: number): unknown[]
```

**See Also:** [`meshCellHighlight`](meshCellHighlight.md) · [`meshCellLabel`](meshCellLabel.md) · [`meshCellMarker`](meshCellMarker.md) · [`meshCellStyle`](meshCellStyle.md)
<!-- END GENERATED -->

Drawing functions per mesh cell (Mathematica `MeshCellShapeFunction` parity).

## Details

- Rules attach `(coordinates, cell) => shape` functions; reading a cell evaluates its function, a cell without one falls back to its `meshPrimitives` primitive.
- Read forms: one cell returns its shape; no second argument lists the shapes of every annotated cell (default: the largest dimension).

## Examples

### Basic Examples

```ts
const m = arrayMesh([
  [1, 0],
  [0, 1],
]);
const sh = meshCellShapeFunction(m, [{ cells: 2, value: (ctx) => 'star' }]);
meshCellShapeFunction(sh)[0]; // => "star"
```

## See Also

[`meshPrimitives`](meshPrimitives.md), [`meshCellStyle`](meshCellStyle.md), and [`meshCellLabel`](meshCellLabel.md).
