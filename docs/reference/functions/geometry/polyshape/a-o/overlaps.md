# overlaps

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
overlaps(a: Polyshape, b: Polyshape): boolean
overlaps(shapes: readonly Polyshape[]): boolean[][]
```

**See Also:** [`addboundary`](addboundary.md) · [`boundary`](boundary.md) · [`boundaryshape`](boundaryshape.md) · [`holes`](holes.md) · [`inpolygon`](inpolygon.md) · [`isInterior`](isInterior.md) · [`ishole`](ishole.md) · [`isinterior`](isinterior-2.md)
<!-- END GENERATED -->

Overlap test between two polyshapes, or the pairwise matrix for a set.

## Details

- `overlaps(a, b)` returns `true` when the intersection of the two polyshapes has positive area (threshold `1e-12`); the bounding boxes are tested first as a cheap rejection.
- `overlaps(shapes)` on an array returns the symmetric boolean matrix `m[i][j]` of pairwise overlaps; the diagonal is the shape's own positive-area flag.
- Edge-touching (zero-area) contact does not count as overlapping.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
overlaps(sq, translate(sq, 2, 1)); // => true
overlaps(sq, translate(sq, 10, 0)); // => false
```

### Scope

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
overlaps([sq, translate(sq, 2, 1), translate(sq, 10, 0)]);
// => [[true, true, false], [true, true, false], [false, false, true]]
```

## See Also

[`polyIntersect`](../p-t/polyIntersect.md) computes the intersection itself; [`rectint`](../p-t/rectint.md) is the rectangle-only area form.
