# BiweightMidvariance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
BiweightMidvariance(x: NumericSequence, c?: number): number
BiweightMidvariance(x: NumericMatrix2D, c?: number): number[]
```

**See Also:** [`AugmentedSymmetricPolynomial`](AugmentedSymmetricPolynomial.md) · [`BiweightLocation`](BiweightLocation.md) · [`Counts`](Counts.md) · [`Cumulant`](Cumulant.md) · [`MinMax`](../m-o/MinMax.md) · [`RootMeanSquare`](../p-r/RootMeanSquare.md) · [`bayes_mvs`](bayes_mvs.md) · [`bounds`](bounds.md)
<!-- END GENERATED -->

Biweight midvariance, a robust dispersion estimate of a sample.

## Details

- Computes `n · Σ_{|u|<1} (x − M)² (1 − u²)⁴ / (Σ_{|u|<1} (1 − u²)(1 − 5u²))²` with `u = (x − M)/(c·MAD)` around the median.
- The scaling parameter `c` defaults to `9`.
- A NaN in the input returns NaN; an empty input throws.
- A zero MAD returns 0.

## Examples

### Basic Examples

```ts
BiweightMidvariance([1, 2, 3, 4, 100]); // => 2.028911913282182
BiweightMidvariance([1, 2, 3]); // => 0.7012180905216802
```

## See Also

[`BiweightLocation`](BiweightLocation.md) is the matching location estimator.
