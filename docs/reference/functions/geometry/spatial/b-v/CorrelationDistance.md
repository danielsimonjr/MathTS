# CorrelationDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/spatial/distances.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/spatial/distances.ts)

**Surfaces:** functions export

**Usage**

```ts
CorrelationDistance(u: ScientificVector, v: ScientificVector): number
```

**See Also:** [`BrayCurtisDistance`](BrayCurtisDistance.md) · [`CanberraDistance`](CanberraDistance.md) · [`CosineDistance`](CosineDistance.md)
<!-- END GENERATED -->

Correlation distance: `1 − `Pearson correlation of the two vectors.

## Details

- The correlation is computed over mean-centered vectors and clamped to `[-1, 1]` before the `1 −` step; the result lies in `[0, 2]`.
- Matches `scipy.spatial.distance.correlation` and Mathematica `CorrelationDistance`.
- A constant vector (zero centered spread) has no correlation: the result is `NaN`. A NaN component short-circuits to `NaN`.

## Examples

### Basic Examples

```ts
CorrelationDistance([1, 2, 3], [1, 2, 3]); // => 0
CorrelationDistance([1, 2, 3], [3, 2, 1]); // => 2
```

Perfectly correlated vectors give `0`; perfectly anti-correlated give `2`.

## See Also

[`CosineDistance`](CosineDistance.md) is the same shape without mean-centering; [`normalizedSquaredEuclideanDistance`](normalizedSquaredEuclideanDistance.md) is the Mathematica counterpart metric.
