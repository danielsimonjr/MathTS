# ringPerimeter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polygon-boolean.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polygon-boolean.ts)

**Surfaces:** functions export

**Usage**

```ts
ringPerimeter(ring: readonly (readonly number[])[]): number
```

**See Also:** [`booleanPolygonOp`](../a-o/booleanPolygonOp.md) · [`pointInRingsStatus`](pointInRingsStatus.md) · [`pointOnSegment2D`](pointOnSegment2D.md) · [`pointToSegmentDist2D`](pointToSegmentDist2D.md) · [`ringCentroid`](ringCentroid.md) · [`signedRingArea`](signedRingArea.md)
<!-- END GENERATED -->

Closed perimeter length of a 2-D ring.

## Details

- `ringPerimeter(ring)` sums the edge lengths over the vertex loop, closing from the last vertex back to the first; the ring need not repeat its first vertex.
- The result is orientation-independent.

## Examples

### Basic Examples

```ts
ringPerimeter([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]); // => 14
```

## See Also

[`polygonPerimeter`](../../shapes/p-x/polygonPerimeter.md) (shapes) is the public polygon form; [`ringCentroid`](ringCentroid.md) weights the same loop by area.
