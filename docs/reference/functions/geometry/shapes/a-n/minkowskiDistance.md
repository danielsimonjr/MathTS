# minkowskiDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/extended.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/extended.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
minkowskiDistance(aInput: ScientificVector, bInput: ScientificVector, p: f64): f64
```

**See Also:** [`area`](area.md) · [`centroid`](centroid.md) · [`chebyshevDistance`](chebyshevDistance.md) · [`coordinateTransform`](coordinateTransform.md) · [`delaunayTriangulation`](delaunayTriangulation.md) · [`kdTree`](kdTree.md) · [`kdTreeNearest`](kdTreeNearest.md) · [`manhattanDistance`](manhattanDistance.md)
<!-- END GENERATED -->

Minkowski (Lp) distance between two points, for `p >= 1`.

## Details

- Computes `(Σ|aᵢ − bᵢ|ᵖ)^(1/p)` over `min(a.length, b.length)` dimensions.
- `p = 1` gives the Manhattan distance; `p = Infinity` delegates exactly to `chebyshevDistance`.
- `p < 1` throws (the metric is then not a metric); `p` must be a number, enforced by the typed dispatch.

## Examples

### Basic Examples

```ts
minkowskiDistance([0, 0], [3, 4], 3); // => 4.497941445275415
```

### Scope

```ts
minkowskiDistance([1, 5, 2], [4, 1, 8], Infinity); // => 6
```

### Possible Issues

- Sub-metric orders throw rather than falling back:
  `minkowskiDistance([0, 0], [1, 1], 0.5)` throws `minkowskiDistance: p must be >= 1`.

## See Also

[`manhattanDistance`](manhattanDistance.md) and [`chebyshevDistance`](chebyshevDistance.md) are the `p = 1` and `p = ∞` endpoints; [`distanceND`](distanceND.md) is the `p = 2` case.
