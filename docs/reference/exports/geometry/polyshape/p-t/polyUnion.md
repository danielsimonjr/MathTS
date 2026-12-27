# polyUnion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
polyUnion(a: Polyshape, b: Polyshape): Polyshape
```

**See Also:** [`addboundary`](../a-o/addboundary.md) · [`boundary`](../a-o/boundary.md) · [`boundaryshape`](../a-o/boundaryshape.md) · [`holes`](../a-o/holes.md) · [`inpolygon`](../a-o/inpolygon.md) · [`isInterior`](../a-o/isInterior.md) · [`ishole`](../a-o/ishole.md) · [`isinterior`](../a-o/isinterior-2.md)
<!-- END GENERATED -->

Boolean union of two polyshapes.

## Details

- `polyUnion(a, b)` returns the merged surface as a new polyshape; overlapping inputs fuse and the result is always simplified.
- Both arguments must be `Polyshape` instances; the ring engine is `booleanPolygonOp` with `'union'`.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
polyUnion(sq, translate(sq, 2, 1)).area(); // => 20
```

Union `24 − 4` of overlap: the overlapping area counts once.

## See Also

[`polyIntersect`](polyIntersect.md), [`polySubtract`](polySubtract.md) and [`polyXor`](polyXor.md) are the other boolean ops; [`addboundary`](../a-o/addboundary.md) appends non-merging rings.
