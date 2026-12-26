# pointInRingsStatus

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polygon-boolean.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polygon-boolean.ts)

**Surfaces:** functions export

**Usage**

```ts
pointInRingsStatus(px: number, py: number, rings: readonly (readonly (readonly number[])[])[], tol?: number): PointInPolygonStatus
```

**See Also:** [`booleanPolygonOp`](../a-o/booleanPolygonOp.md) · [`pointOnSegment2D`](pointOnSegment2D.md) · [`pointToSegmentDist2D`](pointToSegmentDist2D.md) · [`ringCentroid`](ringCentroid.md) · [`ringPerimeter`](ringPerimeter.md) · [`signedRingArea`](signedRingArea.md)
<!-- END GENERATED -->

Even-odd point-in-rings status with an exact boundary flag.

## Details

- `pointInRingsStatus(px, py, rings, tol?)` tests one point against a collection of closed rings (holes included) and returns `{ inPolygon, onBoundary }`.
- Classification is even-odd parity over the rings; a point within the boundary snap tolerance (default `1e-11`) of an edge sets `onBoundary` — and membership includes the boundary.
- The primitive underneath `inpolygon` and `isinterior`; it takes raw scalar coordinates, no polyshape object.

## Examples

### Basic Examples

```ts
pointInRingsStatus(1, 1, [
  [
    [0, 0],
    [4, 0],
    [4, 3],
    [0, 3],
  ],
]);
// => { inPolygon: true, onBoundary: false }
```

### Scope

```ts
pointInRingsStatus(9, 9, [
  [
    [0, 0],
    [4, 0],
    [4, 3],
    [0, 3],
  ],
]);
// => { inPolygon: false, onBoundary: false }
```

## See Also

[`inpolygon`](../a-o/inpolygon.md) is the batch MATLAB-parity form; [`pointOnSegment2D`](pointOnSegment2D.md) and [`pointToSegmentDist2D`](pointToSegmentDist2D.md) are the single-edge primitives.
