# addboundary

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
addboundary(ps: Polyshape, xOrVerts: readonly number[] | readonly (readonly number[])[], y?: readonly number[], options?: PolyshapeOptions): Polyshape
```

**See Also:** [`boundary`](boundary.md) · [`boundaryshape`](boundaryshape.md) · [`holes`](holes.md) · [`inpolygon`](inpolygon.md) · [`isInterior`](isInterior.md) · [`ishole`](ishole.md) · [`isinterior`](isinterior-2.md) · [`issimplified`](issimplified.md)
<!-- END GENERATED -->

Appends one or more boundary loops to a polyshape.

## Details

- `addboundary(ps, vertices, options?)` or `addboundary(ps, x, y, options?)` merges the added ring(s) with the existing boundaries and re-simplifies (unless `{ simplify: false }`).
- `NaN` separators inside the added arrays start further rings, as in `polyshape`.
- Overlapping additions are re-unioned by the simplification pass, so the result stays a clean polyshape.
- The first argument must be a `Polyshape`.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
const two = addboundary(sq, [
  [10, 0],
  [12, 0],
  [12, 2],
  [10, 2],
]);
two.numRegions; // => 2
```

## See Also

[`polyshape`](../p-t/polyshape.md) starts the object; [`rmboundary`](../p-t/rmboundary.md) removes boundary rings again.
