# Cumulant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
Cumulant(x: NumericSequence, r: number, opts?: CumulantOptions): number
Cumulant(x: NumericMatrix2D, r: number, opts?: CumulantOptions): number[]
```

**See Also:** [`AugmentedSymmetricPolynomial`](AugmentedSymmetricPolynomial.md) · [`BiweightLocation`](BiweightLocation.md) · [`BiweightMidvariance`](BiweightMidvariance.md) · [`Counts`](Counts.md) · [`MinMax`](../m-o/MinMax.md) · [`RootMeanSquare`](../p-r/RootMeanSquare.md) · [`bayes_mvs`](bayes_mvs.md) · [`bounds`](bounds.md)
<!-- END GENERATED -->

The r-th sample cumulant of a sample (`Cumulant[list, r]` parity).

## Details

- `r` is a positive integer. Order 1 is the mean; higher orders follow the exact central-moment recurrence `κ_r = μ_r − Σ C(r−1, m−1) κ_m μ_{r−m}`.
- `{ unbiased: true }` returns Fisher's unbiased k-statistic; it is supported for orders 1 to 4.
- A NaN in the input returns NaN; an empty input throws.
- An unknown option or a non-positive order throws.

## Examples

### Basic Examples

```ts
Cumulant([0, 1, 2, 3], 2); // => 1.25
Cumulant([0, 1, 2, 3], 3); // => 0
```

### Scope

```ts
Cumulant([1, 2, 3, 4, 5], 2, { unbiased: true }); // => 2.5
```

## See Also

[`kurtosis`](../i-l/kurtosis.md) and [`skewness`](../s/skewness.md) build on the same central moments.
