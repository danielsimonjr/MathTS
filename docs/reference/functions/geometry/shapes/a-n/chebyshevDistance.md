# chebyshevDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/extended.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/extended.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
chebyshevDistance(aInput: ScientificVector, bInput: ScientificVector): f64
```

**See Also:** [`area`](area.md) · [`centroid`](centroid.md) · [`coordinateTransform`](coordinateTransform.md) · [`delaunayTriangulation`](delaunayTriangulation.md) · [`kdTree`](kdTree.md) · [`kdTreeNearest`](kdTreeNearest.md) · [`manhattanDistance`](manhattanDistance.md) · [`minkowskiDistance`](minkowskiDistance.md)
<!-- END GENERATED -->

Chebyshev (L∞) distance between two points.

## Details

- Returns the largest absolute coordinate difference over `min(a.length, b.length)` dimensions.
- For `p = Infinity` the metric family of `minkowskiDistance` reduces exactly to this function.
- No dimensional check: extra coordinates of the longer vector are ignored.

## Examples

### Basic Examples

```ts
chebyshevDistance([1, 5, 2], [4, 1, 8]); // => 6
```

### Properties and Relations

```ts
const a = [1, 5, 2];
chebyshevDistance(a, a); // => 0
manhattanDistance(a, [4, 1, 8]); // => 13
```

Chebyshev is always the largest `minkowskiDistance` result and never larger than `manhattanDistance` (`6 ≤ 13` here).

## See Also

[`minkowskiDistance`](minkowskiDistance.md) with `Infinity` delegates here; [`manhattanDistance`](manhattanDistance.md) is the L1 sibling.
