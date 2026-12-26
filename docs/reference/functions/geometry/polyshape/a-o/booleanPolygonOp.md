# booleanPolygonOp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polygon-boolean.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polygon-boolean.ts)

**Surfaces:** functions export

**Usage**

```ts
booleanPolygonOp(ringsA: readonly (readonly (readonly number[])[])[], ringsB: readonly (readonly (readonly number[])[])[], op: PolygonBooleanOp): Ring2D[]
```

**See Also:** [`pointInRingsStatus`](../p-t/pointInRingsStatus.md) · [`pointOnSegment2D`](../p-t/pointOnSegment2D.md) · [`pointToSegmentDist2D`](../p-t/pointToSegmentDist2D.md) · [`ringCentroid`](../p-t/ringCentroid.md) · [`ringPerimeter`](../p-t/ringPerimeter.md) · [`signedRingArea`](../p-t/signedRingArea.md)
<!-- END GENERATED -->

Canonical boolean ring operation: union, intersect, subtract or xor.

## Details

- `booleanPolygonOp(ringsA, ringsB, op)` runs the op over the two ring collections and returns canonical simplified rings: solid outers CCW, holes CW.
- Valid `op` values: `'union'`, `'intersect'`, `'subtract'`, `'xor'`; anything else throws.
- This is the engine the typed wrappers (`polyUnion`, `polyIntersect`, `polySubtract`, `polyXor`) call; the raw form takes ring arrays instead of polyshape objects.

## Examples

### Basic Examples

```ts
booleanPolygonOp(
  [
    [
      [0, 0],
      [4, 0],
      [4, 3],
      [0, 3],
    ],
  ],
  [
    [
      [2, 0],
      [6, 0],
      [6, 3],
      [2, 3],
    ],
  ],
  'intersect'
); // => [[[2, 0], [4, 0], [4, 3], [2, 3]]]
```

The overlap of the two rectangles comes back as one canonical CCW ring.

## See Also

[`polyUnion`](../p-t/polyUnion.md), [`polyIntersect`](../p-t/polyIntersect.md), [`polySubtract`](../p-t/polySubtract.md) and [`polyXor`](../p-t/polyXor.md) are the polyshape-typed wrappers.
