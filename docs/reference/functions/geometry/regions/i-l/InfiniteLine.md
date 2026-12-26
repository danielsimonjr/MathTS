# InfiniteLine

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
InfiniteLine(pointOrPair: readonly number[] | readonly [readonly number[], readonly number[]], direction?: readonly number[]): RegionObject
```

**See Also:** [`Ball`](../a-b/Ball.md) · [`Circle`](../c/Circle.md) · [`Disk`](../d-f/Disk.md) · [`HalfLine`](../g-h/HalfLine.md) · [`ImplicitRegion`](ImplicitRegion.md) · [`MeshRegion`](../m-n/MeshRegion.md) · [`Polygon`](../o-p/Polygon.md) · [`RegularPolygon`](../r-1/RegularPolygon.md)
<!-- END GENERATED -->

1-D infinite line `{ p1 + t * direction : t in R }` (Mathematica `InfiniteLine` parity).

## Details

- `measure()` is `Infinity`; the line is unbounded in both directions.
- Accepts `InfiniteLine([p1, p2])` (the line through the two points) or `InfiniteLine(point, direction)`.
- `contains` is true on points within floating-point tolerance of the line.
- `signedDistance` returns the non-negative Euclidean distance to the line (the ambient dimension is ≥ 2, so the distance is never signed).

## Examples

### Basic Examples

```ts
InfiniteLine([
  [0, 0],
  [1, 1],
]).measure(); // => Infinity
InfiniteLine([0, 0], [1, 1]).contains([5, 5]); // => true
```

### Scope

```ts
InfiniteLine([0, 0], [1, 1]).contains([5, 6]); // => false
```

### Possible Issues

- The measure is infinite; use `contains` or `signedDistance` for point queries.

## See Also

[`HalfLine`](../g-h/HalfLine.md), [`hyperplane`](../g-h/hyperplane.md), and [`infinitePlane`](infinitePlane.md).
