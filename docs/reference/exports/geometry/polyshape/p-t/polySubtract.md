# polySubtract

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
polySubtract(a: Polyshape, b: Polyshape): Polyshape
```

**See Also:** [`addboundary`](../a-o/addboundary.md) · [`boundary`](../a-o/boundary.md) · [`boundaryshape`](../a-o/boundaryshape.md) · [`holes`](../a-o/holes.md) · [`inpolygon`](../a-o/inpolygon.md) · [`isInterior`](../a-o/isInterior.md) · [`ishole`](../a-o/ishole.md) · [`isinterior`](../a-o/isinterior-2.md)
<!-- END GENERATED -->

Boolean difference `a \ b` of two polyshapes.

## Details

- `polySubtract(a, b)` removes `b` from `a` as a new polyshape; cutting `b` fully through `a` can split it into several regions.
- Named `polySubtract` to avoid colliding with the arithmetic `subtract`; the ring engine behind it is `booleanPolygonOp` with `'subtract'`.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
polySubtract(sq, translate(sq, 2, 1)).area(); // => 8
```

## See Also

[`rmholes`](rmholes.md) removes interior holes instead of cutting; [`polyXor`](polyXor.md) keeps both remainders.
