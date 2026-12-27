# normalizedSquaredEuclideanDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/spatial/normalized-distance.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/spatial/normalized-distance.ts)

**Surfaces:** functions export

**Usage**

```ts
normalizedSquaredEuclideanDistance(u: readonly number[] | Float64Array, v: readonly number[] | Float64Array): number
```

<!-- END GENERATED -->

Normalized squared Euclidean distance of two vectors (Mathematica parity).

## Details

- Computes `|c(u) − c(v)|² / (2·(|c(u)|² + |c(v)|²))` with `c(x) = x − mean(x)`; the result lies in `[0, 1]`.
- Two constant vectors give `0` (the spread test returns early, so no division by zero happens); both inputs empty also gives `0`.
- Inputs are validated: both must be numeric arrays of equal length, and any non-finite element yields `NaN`.
- The squares are scaled by the largest element magnitude, so extreme magnitudes neither overflow nor underflow.

## Examples

### Basic Examples

```ts
normalizedSquaredEuclideanDistance([1, 2, 3], [1, 2, 3]); // => 0
```

### Scope

```ts
normalizedSquaredEuclideanDistance([1, 2], [2, 1]); // => 1
normalizedSquaredEuclideanDistance([3, 3], [3, 3]); // => 0
```

Opposite centered vectors saturate at `1`; constant vectors give `0` even when unequal to each other's mean.

## See Also

[`CorrelationDistance`](CorrelationDistance.md) and [`CosineDistance`](CosineDistance.md) are the normalized dissimilarities of `scipy.spatial.distance`.
