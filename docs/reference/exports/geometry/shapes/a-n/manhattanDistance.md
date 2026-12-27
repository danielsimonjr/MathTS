# manhattanDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/extended.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/extended.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
manhattanDistance(aInput: ScientificVector, bInput: ScientificVector): f64
```

**See Also:** [`area`](area.md) · [`centroid`](centroid.md) · [`chebyshevDistance`](chebyshevDistance.md) · [`coordinateTransform`](coordinateTransform.md) · [`delaunayTriangulation`](delaunayTriangulation.md) · [`kdTree`](kdTree.md) · [`kdTreeNearest`](kdTreeNearest.md) · [`minkowskiDistance`](minkowskiDistance.md)
<!-- END GENERATED -->

Manhattan (L1) distance between two points.

## Details

- Sums absolute coordinate differences over `min(a.length, b.length)` dimensions.
- No dimensional check: extra coordinates of the longer vector are ignored.

## Examples

### Basic Examples

```ts
manhattanDistance([1, 5, 2], [4, 1, 8]); // => 13
```

### Properties and Relations

```ts
const a = [1, 5, 2];
manhattanDistance(a, a); // => 0
minkowskiDistance(a, [4, 1, 8], 1); // equals manhattanDistance: 13
```

## See Also

[`minkowskiDistance`](minkowskiDistance.md) with `p = 1` reduces here; [`chebyshevDistance`](chebyshevDistance.md) is the L∞ bound.
