# pointToSegmentDist2D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polygon-boolean.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polygon-boolean.ts)

**Surfaces:** functions export

**Usage**

```ts
pointToSegmentDist2D(px: number, py: number, ax: number, ay: number, bx: number, by: number): number
```

**See Also:** [`booleanPolygonOp`](../a-o/booleanPolygonOp.md) · [`pointInRingsStatus`](pointInRingsStatus.md) · [`pointOnSegment2D`](pointOnSegment2D.md) · [`ringCentroid`](ringCentroid.md) · [`ringPerimeter`](ringPerimeter.md) · [`signedRingArea`](signedRingArea.md)
<!-- END GENERATED -->

Exact distance from a point to a closed 2-D segment.

## Details

- `pointToSegmentDist2D(px, py, ax, ay, bx, by)` clamps the projection parameter to `[0, 1]`, so the result is the distance to the segment, not to the infinite line; a degenerate segment measures to its single point.

## Examples

### Basic Examples

```ts
pointToSegmentDist2D(2, 1, 0, 0, 4, 0); // => 1
```

### Scope

```ts
pointToSegmentDist2D(6, 0, 0, 0, 4, 0); // => 2
```

Past the segment end the distance measures to the endpoint `[4, 0]`.

## See Also

[`distancePointToLine2D`](../../shapes/a-n/distancePointToLine2D.md) (shapes) is the typed-dispatch sibling; [`pointOnSegment2D`](pointOnSegment2D.md) answers the zero-distance case.
