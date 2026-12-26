# signedRingArea

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polygon-boolean.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polygon-boolean.ts)

**Surfaces:** functions export

**Usage**

```ts
signedRingArea(ring: readonly (readonly number[])[]): number
```

**See Also:** [`booleanPolygonOp`](../a-o/booleanPolygonOp.md) · [`pointInRingsStatus`](pointInRingsStatus.md) · [`pointOnSegment2D`](pointOnSegment2D.md) · [`pointToSegmentDist2D`](pointToSegmentDist2D.md) · [`ringCentroid`](ringCentroid.md) · [`ringPerimeter`](ringPerimeter.md)
<!-- END GENERATED -->

Signed shoelace area of a 2-D ring: positive CCW, negative CW.

## Details

- `signedRingArea(ring)` integrates the vertex loop without taking the absolute value; the sign encodes the orientation the polyshape winding conventions rely on (outer CCW, holes CW).
- A degenerate ring returns `0`.

## Examples

### Basic Examples

```ts
signedRingArea([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]); // => 12
signedRingArea([
  [0, 0],
  [0, 3],
  [4, 3],
  [4, 0],
]); // => -12
```

The reversed vertex order flips the sign, not the magnitude.

## See Also

[`ishole`](../a-o/ishole.md) reads this sign; [`ringCentroid`](ringCentroid.md) and [`ringPerimeter`](ringPerimeter.md) measure the same loop.
