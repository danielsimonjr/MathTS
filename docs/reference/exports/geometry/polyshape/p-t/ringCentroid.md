# ringCentroid

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polygon-boolean.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polygon-boolean.ts)

**Surfaces:** functions export

**Usage**

```ts
ringCentroid(ring: readonly (readonly number[])[]): [number, number]
```

**See Also:** [`booleanPolygonOp`](../a-o/booleanPolygonOp.md) · [`pointInRingsStatus`](pointInRingsStatus.md) · [`pointOnSegment2D`](pointOnSegment2D.md) · [`pointToSegmentDist2D`](pointToSegmentDist2D.md) · [`ringPerimeter`](ringPerimeter.md) · [`signedRingArea`](signedRingArea.md)
<!-- END GENERATED -->

Area-weighted centroid of a simple 2-D ring.

## Details

- `ringCentroid(ring)` applies the shoelace centroid formula to the closed vertex loop; the ring does not need to repeat its first vertex.
- For a degenerate (zero-area) ring the division blows up rather than throwing — check the area first when the input can be degenerate.

## Examples

### Basic Examples

```ts
ringCentroid([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]); // => [2, 1.5]
```

## See Also

[`centroid`](../../shapes/a-n/centroid.md) (shapes) is the public polygon form; [`signedRingArea`](signedRingArea.md) supplies the weight.
