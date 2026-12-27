# pointOnSegment2D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polygon-boolean.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polygon-boolean.ts)

**Surfaces:** functions export

**Usage**

```ts
pointOnSegment2D(px: number, py: number, ax: number, ay: number, bx: number, by: number, tol?: number): boolean
```

**See Also:** [`booleanPolygonOp`](../a-o/booleanPolygonOp.md) · [`pointInRingsStatus`](pointInRingsStatus.md) · [`pointToSegmentDist2D`](pointToSegmentDist2D.md) · [`ringCentroid`](ringCentroid.md) · [`ringPerimeter`](ringPerimeter.md) · [`signedRingArea`](signedRingArea.md)
<!-- END GENERATED -->

Point-on-closed-segment test within tolerance.

## Details

- `pointOnSegment2D(px, py, ax, ay, bx, by, tol?)` is `true` when the point lies on the closed segment from `(ax, ay)` to `(bx, by)`; the endpoints count.
- The tolerance (default `1e-11`) bounds both the collinearity residual and the along-segment parameter.

## Examples

### Basic Examples

```ts
pointOnSegment2D(2, 0, 0, 0, 4, 0); // => true
pointOnSegment2D(2, 0.5, 0, 0, 4, 0); // => false
```

## See Also

[`pointToSegmentDist2D`](pointToSegmentDist2D.md) measures the distance the test thresholds; [`pointInRingsStatus`](pointInRingsStatus.md) lifts the test to polygon rings.
