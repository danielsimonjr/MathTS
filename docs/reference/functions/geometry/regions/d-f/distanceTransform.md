# distanceTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/distances-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/distances-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
distanceTransform(data: readonly number[] | Float64Array, metric?: DistanceTransformMetric): number[]
distanceTransform(data: readonly (readonly number[])[], metric?: DistanceTransformMetric): number[][]
```

**See Also:** [`binaryDistance`](../a-b/binaryDistance.md) · [`canonicalWarpingDistance`](../c/canonicalWarpingDistance.md) · [`damerauLevenshteinDistance`](damerauLevenshteinDistance.md) · [`diceDissimilarity`](diceDissimilarity.md) · [`featureDistance`](featureDistance.md) · [`geodesicClosing`](../g-h/geodesicClosing.md) · [`geodesicDilation`](../g-h/geodesicDilation.md) · [`geodesicErosion`](../g-h/geodesicErosion.md)
<!-- END GENERATED -->

Distance-to-zero field of a 1-D array (Mathematica `DistanceTransform` parity, 1-D core).

## Details

- Each output entry is the distance from that position to the nearest entry holding `0`, under `metric`: `'euclidean'`, `'manhattan'`, or `'chessboard'`.
- Euclidean uses an exact `O(n)` lower-envelope-of-parabolas pass; an all-zero input gives all zeros.
- The output matches the input shape.

## Examples

### Basic Examples

```ts
distanceTransform([1, 1, 0, 1]); // => [2, 1, 0, 1]
```

## See Also

[`geodesicDilation`](../g-h/geodesicDilation.md), [`geometricMeanFilter`](../g-h/geometricMeanFilter.md), and [`regionDistanceFunction`](../r-1/regionDistanceFunction.md).
