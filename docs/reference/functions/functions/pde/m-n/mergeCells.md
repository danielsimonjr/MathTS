# mergeCells

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-boolean.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-boolean.ts)

**Surfaces:** functions export

**Usage**

```ts
mergeCells(gm: PDEGeometry, cellIDs?: readonly number[]): PDEGeometry
```

**See Also:** [`geometryIntersect`](../g-l/geometryIntersect.md) · [`geometrySubtract`](../g-l/geometrySubtract.md) · [`geometryUnion`](../g-l/geometryUnion.md)
<!-- END GENERATED -->

Merges neighbouring cells (or 2-D faces) of a geometry into one.

## Details

- `mergeCells(gm, cellIDs?)` merges the listed IDs — every cell by default — into one; the merged cell is renumbered and comes last in 3-D, and IDs keep 1-based addressing.
- `cellIDs` needs two or more IDs that share faces (an unknown ID or a disconnected set throws `RangeError`); a void cell cannot be merged.
- Stacked prisms over one base stay prisms; other merged shapes become a polyhedron.

## Examples

### Basic Examples

```ts
const a = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
const b = fegeometry({ shape: 'rectangle', x: [1, 3], y: [0, 1] });
const u = geometryUnion(a, b, { KeepBoundaries: true });
geometryArea(mergeCells(u)); // => 3
```

## See Also

[`geometryUnion`](../g-l/geometryUnion.md) with `KeepBoundaries` sets the cells up, and [`deleteCell`](../a-d/deleteCell.md) removes one instead.
