# boundaryshape

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
boundaryshape(ps: Polyshape, id: number): Polyshape
```

**See Also:** [`addboundary`](addboundary.md) · [`boundary`](boundary.md) · [`holes`](holes.md) · [`inpolygon`](inpolygon.md) · [`isInterior`](isInterior.md) · [`ishole`](ishole.md) · [`isinterior`](isinterior-2.md) · [`issimplified`](issimplified.md)
<!-- END GENERATED -->

Extracts one boundary of a polyshape as a standalone solid polyshape.

## Details

- `boundaryshape(ps, id)` returns the boundary's vertices as a new solid polyshape; hole rings come back re-oriented CCW so the result is a solid, not a hole.
- Out-of-range ids throw.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
boundaryshape(sq, 0).area(); // => 12
```

## See Also

[`holes`](holes.md) extracts hole rings the same way; [`boundary`](boundary.md) returns the coordinates instead of an object.
