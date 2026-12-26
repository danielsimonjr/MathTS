# polyScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
polyScale(ps: Polyshape, factor: number | readonly [number, number], refPoint?: readonly [number, number]): Polyshape
```

**See Also:** [`addboundary`](../a-o/addboundary.md) · [`boundary`](../a-o/boundary.md) · [`boundaryshape`](../a-o/boundaryshape.md) · [`holes`](../a-o/holes.md) · [`inpolygon`](../a-o/inpolygon.md) · [`isInterior`](../a-o/isInterior.md) · [`ishole`](../a-o/ishole.md) · [`isinterior`](../a-o/isinterior-2.md)
<!-- END GENERATED -->

Scales a polyshape about a reference point.

## Details

- `polyScale(ps, factor, refPoint?)` takes a scalar or `[sx, sy]` factor about `refPoint` (default `[0, 0]`); zero or non-finite factors throw.
- A negative factor flips the winding: the kernel reverses each ring when `sx·sy < 0`, so the surface semantics stay consistent.
- Hole flags carry over; the sign of the stored area updates through the flip.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
polyScale(sq, 2).area(); // => 48
polyScale(sq, [2, 1]).area(); // => 24
```

### Scope

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
polyScale(sq, 2, [4, 0]).boundingbox(); // => { xlim: [-4, 4], ylim: [0, 6] }
```

Scaling about `[4, 0]` keeps that point fixed.

## See Also

[`translate`](translate.md) and [`polyRotate`](polyRotate.md) are the other Euclidean edits; [`ScalingTransform`](../../transforms/q-t/ScalingTransform.md) (transforms) is the affine object form.
