# featureDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/distances-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/distances-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
featureDistance(u: number | string | readonly number[] | Float64Array, v: number | string | readonly number[] | Float64Array, opts?: FeatureDistanceOptions): number
```

**See Also:** [`binaryDistance`](../a-b/binaryDistance.md) · [`canonicalWarpingDistance`](../c/canonicalWarpingDistance.md) · [`damerauLevenshteinDistance`](damerauLevenshteinDistance.md) · [`diceDissimilarity`](diceDissimilarity.md) · [`distanceTransform`](distanceTransform.md) · [`geodesicClosing`](../g-h/geodesicClosing.md) · [`geodesicDilation`](../g-h/geodesicDilation.md) · [`geodesicErosion`](../g-h/geodesicErosion.md)
<!-- END GENERATED -->

Distance between feature values (Mathematica `FeatureDistance` parity).

## Details

- Numeric scalars and vectors default to Euclidean distance; strings default to the normalized Damerau–Levenshtein distance.
- `opts.metric` switches to `'euclidean'`, `'manhattan'`, `'chebyshev'`, `'cosine'`, or `'damerauLevenshtein'`; a custom callback is also accepted.
- The result is non-negative.

## Examples

### Basic Examples

```ts
featureDistance(0, 3); // => 3
featureDistance('a', 'b'); // => 1
```

## See Also

[`damerauLevenshteinDistance`](damerauLevenshteinDistance.md), [`binaryDistance`](../a-b/binaryDistance.md), and [`squaredEuclideanDistance`](../s/squaredEuclideanDistance.md).
