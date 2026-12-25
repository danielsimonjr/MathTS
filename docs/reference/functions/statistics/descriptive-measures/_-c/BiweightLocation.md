# BiweightLocation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
BiweightLocation(x: NumericSequence, cOrOpts?: number | BiweightLocationOptions): number
BiweightLocation(x: NumericMatrix2D, cOrOpts?: number | BiweightLocationOptions): number[]
```

**See Also:** [`AugmentedSymmetricPolynomial`](AugmentedSymmetricPolynomial.md) · [`BiweightMidvariance`](BiweightMidvariance.md) · [`Counts`](Counts.md) · [`Cumulant`](Cumulant.md) · [`MinMax`](../m-o/MinMax.md) · [`RootMeanSquare`](../p-r/RootMeanSquare.md) · [`bayes_mvs`](bayes_mvs.md) · [`bounds`](bounds.md)
<!-- END GENERATED -->

Tukey's biweight location M-estimator, an iterative robust estimate of the center of a sample.

## Details

- Starts at the sample median and runs an iteratively reweighted loop; it converges to a point where observations beyond `c` scaled-MAD units carry no weight.
- The tuning constant `c` defaults to `6`; pass a number or `{ c, initialPoint, tol, maxIterations }`.
- A NaN in the input returns NaN; an empty input throws.

## Examples

### Basic Examples

```ts
BiweightLocation([1, 2, 3, 4, 100]); // => 2.500000000000066
BiweightLocation([1, 2, 3]); // => 2
```

### Possible Issues

- A NaN in the input returns NaN; the estimator has no omit policy.

## See Also

[`BiweightMidvariance`](BiweightMidvariance.md) is the matching dispersion estimator.
