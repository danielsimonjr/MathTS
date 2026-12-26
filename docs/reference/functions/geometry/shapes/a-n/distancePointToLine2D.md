# distancePointToLine2D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/distances.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/distances.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
distancePointToLine2D(pointInput: ScientificVector, lineStartInput: ScientificVector, lineEndInput: ScientificVector): f64
```

**See Also:** [`distance2D`](distance2D.md) · [`distance3D`](distance3D.md) · [`distanceND`](distanceND.md)
<!-- END GENERATED -->

Shortest distance from a point to a line segment in 2-D.

## Details

- Handles the full topology: the projection parameter `t` is clamped to `[0, 1]`, so a point beyond an endpoint measures to that endpoint, not to the infinite line.
- A degenerate segment (both endpoints equal) measures the plain point-to-point distance.
- Returns `0` when the point lies on the segment.

## Examples

### Basic Examples

```ts
distancePointToLine2D([0, 1], [0, 0], [4, 0]); // => 1
```

### Scope

```ts
distancePointToLine2D([5, 0], [0, 0], [4, 0]); // => 1
```

The point past the segment end measures to the endpoint `[4, 0]`.

### Properties and Relations

```ts
distancePointToLine2D([1, 2], [0, 0], [4, 0]); // => 2
distancePointToLine2D([1, 1], [0, 0], [4, 0]); // => 1
```

A point on the segment returns `0`.

### Possible Issues

- The name says line, the behavior is segment: for the distance to the full infinite line, project without clamping instead.

## See Also

[`intersectSegments2D`](intersectSegments2D.md) finds the crossing point itself; [`pointToSegmentDist2D`](../../polyshape/p-t/pointToSegmentDist2D.md) ([`polyshape`](../../polyshape/p-t/polyshape.md)) is the MATLAB-parity sibling.
