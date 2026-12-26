# polyXor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
polyXor(a: Polyshape, b: Polyshape): Polyshape
```

**See Also:** [`addboundary`](../a-o/addboundary.md) · [`boundary`](../a-o/boundary.md) · [`boundaryshape`](../a-o/boundaryshape.md) · [`holes`](../a-o/holes.md) · [`inpolygon`](../a-o/inpolygon.md) · [`isInterior`](../a-o/isInterior.md) · [`ishole`](../a-o/ishole.md) · [`isinterior`](../a-o/isinterior-2.md)
<!-- END GENERATED -->

Boolean symmetric difference of two polyshapes.

## Details

- `polyXor(a, b)` returns the area covered by exactly one of the two inputs: `union − intersect` as a new polyshape.
- The ring engine is `booleanPolygonOp` with `'xor'` and the result is always simplified.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
polyXor(sq, translate(sq, 2, 1)).area(); // => 16
```

## See Also

[`polyUnion`](polyUnion.md) and [`polyIntersect`](polyIntersect.md) compose to the same value; [`polySubtract`](polySubtract.md) keeps one side only.
