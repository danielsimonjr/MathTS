# polyIntersect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
polyIntersect(a: Polyshape, b: Polyshape): Polyshape
```

**See Also:** [`addboundary`](../a-o/addboundary.md) · [`boundary`](../a-o/boundary.md) · [`boundaryshape`](../a-o/boundaryshape.md) · [`holes`](../a-o/holes.md) · [`inpolygon`](../a-o/inpolygon.md) · [`isInterior`](../a-o/isInterior.md) · [`ishole`](../a-o/ishole.md) · [`isinterior`](../a-o/isinterior-2.md)
<!-- END GENERATED -->

Boolean intersection of two polyshapes.

## Details

- `polyIntersect(a, b)` returns the common area as a new polyshape; a disjoint pair gives an empty polyshape.
- The ring engine is `booleanPolygonOp` with `'intersect'`; the result is always simplified.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
polyIntersect(sq, translate(sq, 2, 1)).area(); // => 4
```

## See Also

[`booleanPolygonOp`](../a-o/booleanPolygonOp.md) is the raw-ring engine; [`overlaps`](../a-o/overlaps.md) answers the boolean question only.
