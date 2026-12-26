# BrayCurtisDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/spatial/distances.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/spatial/distances.ts)

**Surfaces:** functions export

**Usage**

```ts
BrayCurtisDistance(u: ScientificVector, v: ScientificVector): number
```

**See Also:** [`CanberraDistance`](CanberraDistance.md) · [`CorrelationDistance`](CorrelationDistance.md) · [`CosineDistance`](CosineDistance.md)
<!-- END GENERATED -->

Bray–Curtis dissimilarity of two vectors: `Σ|uᵢ − vᵢ| / Σ|uᵢ + vᵢ|`.

## Details

- Matches `scipy.spatial.distance.braycurtis` and Mathematica `BrayCurtisDistance`.
- Vectors must be non-empty and of equal length (`TypeError`/`RangeError` otherwise); the inputs go through the scientific-vector coordinate extraction.
- A component-based `NaN` short-circuits: any NaN component returns `NaN` without summing further.
- The result is the plain quotient `num / den`: a zero denominator with a positive numerator yields `Infinity`, and `0 / 0` yields `NaN` — no clamp or error is applied.

## Examples

### Basic Examples

```ts
BrayCurtisDistance([1, 2, 3], [2, 2, 2]); // => 0.16666666666666666
```

### Possible Issues

- Identical-but-negated vectors have a zero denominator and return Infinity:

```ts
BrayCurtisDistance([1, 2], [-1, -2]); // => Infinity
```

## See Also

[`CanberraDistance`](CanberraDistance.md) and [`CosineDistance`](CosineDistance.md) are the other dissimilarities of the category.
