# translate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
translate(ps: Polyshape, dxOrVec: number | readonly [number, number], dy?: number): Polyshape
```

**See Also:** [`addboundary`](../a-o/addboundary.md) · [`boundary`](../a-o/boundary.md) · [`boundaryshape`](../a-o/boundaryshape.md) · [`holes`](../a-o/holes.md) · [`inpolygon`](../a-o/inpolygon.md) · [`isInterior`](../a-o/isInterior.md) · [`ishole`](../a-o/ishole.md) · [`isinterior`](../a-o/isinterior-2.md)
<!-- END GENERATED -->

Translates a polyshape by `(dx, dy)` or `[dx, dy]`.

## Details

- `translate(ps, dx, dy)` or `translate(ps, [dx, dy])` shifts every vertex by the offset; offsets must be finite.
- The hole flags and simplified status carry over untouched; a translation never re-simplifies.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
translate(sq, 1, -1).boundingbox(); // => { xlim: [1, 5], ylim: [-1, 2] }
```

## See Also

[`polyScale`](polyScale.md) and [`polyRotate`](polyRotate.md) are the other Euclidean edits; [`TranslationTransform`](../../transforms/q-t/TranslationTransform.md) (transforms) is the general affine object.
