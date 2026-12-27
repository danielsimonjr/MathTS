# HalfLine

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
HalfLine(originOrPair: readonly number[] | readonly [readonly number[], readonly number[]], direction?: readonly number[]): RegionObject
```

**See Also:** [`Ball`](../a-b/Ball.md) · [`Circle`](../c/Circle.md) · [`Disk`](../d-f/Disk.md) · [`ImplicitRegion`](../i-l/ImplicitRegion.md) · [`InfiniteLine`](../i-l/InfiniteLine.md) · [`MeshRegion`](../m-n/MeshRegion.md) · [`Polygon`](../o-p/Polygon.md) · [`RegularPolygon`](../r-1/RegularPolygon.md)
<!-- END GENERATED -->

1-D ray `{ origin + t * direction : t >= 0 }` (Mathematica `HalfLine` parity).

## Details

- `measure()` is `Infinity`: the ray is unbounded in its forward direction.
- Accepts `HalfLine([p1, p2])` (the ray from `p1` through `p2`) or `HalfLine(origin, direction)`.
- `contains` is true on points of the ray within floating-point tolerance; a point behind the origin or off the ray tests false.
- For a curve (`dimension < embeddingDimension`) `signedDistance` returns the non-negative Euclidean distance to the ray.

## Examples

### Basic Examples

```ts
HalfLine([
  [0, 0],
  [1, 1],
]).measure(); // => Infinity
HalfLine([0, 0], [1, 1]).contains([2, 2]); // => true
```

### Scope

```ts
HalfLine([0, 0], [1, 1]).contains([-1, -1]); // => false
HalfLine([
  [0, 0],
  [1, 1],
]).signedDistance([2, 2]); // => 0
```

### Possible Issues

- The measure is infinite, so volume-style measure queries are not meaningful; use `contains` or `signedDistance`.

## See Also

[`InfiniteLine`](../i-l/InfiniteLine.md), [`hyperplane`](hyperplane.md), and [`halfPlane`](halfPlane.md).
