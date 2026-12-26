# polyRotate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
polyRotate(ps: Polyshape, theta: number, refPoint?: readonly [number, number], options?: PolyRotateOptions): Polyshape
```

**See Also:** [`addboundary`](../a-o/addboundary.md) · [`boundary`](../a-o/boundary.md) · [`boundaryshape`](../a-o/boundaryshape.md) · [`holes`](../a-o/holes.md) · [`inpolygon`](../a-o/inpolygon.md) · [`isInterior`](../a-o/isInterior.md) · [`ishole`](../a-o/ishole.md) · [`isinterior`](../a-o/isinterior-2.md)
<!-- END GENERATED -->

Rotates a polyshape counter-clockwise by an angle.

## Details

- `polyRotate(ps, theta, refPoint?, options?)` rotates every vertex about `refPoint` (default `[0, 0]`); `theta` is in radians unless `{ degrees: true }`.
- Area, hole flags and simplified status carry over; rotation never re-simplifies.
- Non-finite angles or refPoints throw.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
polyRotate(sq, Math.PI / 2).boundingbox(); // => { xlim: [-3, 2.4492935982947064e-16], ylim: [0, 4] }
```

A quarter turn maps the `4 x 3` box to a `3 x 4` upright box about the origin.

### Scope

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
polyRotate(sq, 90, [0, 0], { degrees: true }).area(); // => 12
```

The `degrees: true` option reads the angle in degrees; the area is invariant.

## See Also

[`polyScale`](polyScale.md) and [`translate`](translate.md) are the other Euclidean edits; [`rotateVector2D`](../../shapes/p-x/rotateVector2D.md) (shapes) rotates single vectors.
