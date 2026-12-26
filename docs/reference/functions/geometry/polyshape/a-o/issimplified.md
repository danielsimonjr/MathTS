# issimplified

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
issimplified(ps: Polyshape): boolean
```

**See Also:** [`addboundary`](addboundary.md) · [`boundary`](boundary.md) · [`boundaryshape`](boundaryshape.md) · [`holes`](holes.md) · [`inpolygon`](inpolygon.md) · [`isInterior`](isInterior.md) · [`ishole`](ishole.md) · [`isinterior`](isinterior-2.md)
<!-- END GENERATED -->

Whether the polyshape's rings are clean (no self-intersections or redundancies).

## Details

- `issimplified(ps)` reports the result of the ring-cleanliness check `checkRingsSimplified` over the stored boundaries: no self-intersections, no redundant vertices, correct winding.
- Construction with `{ simplify: false }` skips the repair pass but still measures: a clean square reports `true` either way, and a self-intersecting outline built with `simplify: false` reports `false`.
- The boolean methods (`polyUnion` and siblings) always re-simplify, so their results report `true`.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
issimplified(sq); // => true
```

## See Also

[`polyshape`](../p-t/polyshape.md) documents the `{ simplify }` option; [`sortboundaries`](../p-t/sortboundaries.md) preserves the flag on reorder.
