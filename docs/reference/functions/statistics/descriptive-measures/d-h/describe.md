# describe

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
describe(x: Vec | VectorMatrix, opts?: { skipNaN?: boolean; skipna?: boolean; }): DescribeResult
```

**See Also:** [`_kendallTauCore`](../_-c/_kendallTauCore.md) · [`gmean`](gmean.md) · [`histogram`](histogram.md) · [`hmean`](hmean.md) · [`iqr`](../i-l/iqr.md) · [`kendallTau`](../i-l/kendallTau.md) · [`ptp`](../p-r/ptp.md) · [`sem`](../s/sem.md)
<!-- END GENERATED -->

Summary statistics bundle of a sample (`scipy.stats.describe` parity).

## Details

- Returns `{ nobs, min, max, mean, variance, std, q25, q50, q75, skewness, kurtosis }`.
- The variance is the sample variance (`ddof = 1`), and `std` is the sample standard deviation.
- The skewness and the excess kurtosis are the biased (population) estimates.
- The percentiles use linear (NumPy) interpolation.
- A NaN in the input makes every field NaN except `nobs`, which counts the whole input. With `{ skipNaN: true }` the result describes the values that are not NaN, and `nobs` counts them; if none remain, `nobs` is 0 and the other fields are NaN.
- `Infinity` entries are kept, which differs from SciPy `nan_policy='omit'`.
- An empty input throws.

## Examples

### Basic Examples

```ts
const r = describe([2, 4, 4, 4, 5, 5, 7, 9]);
r.nobs; // => 8
r.mean; // => 5
r.variance; // => 4.571428571428571
r.std; // => 2.138089935299395
r.q50; // => 4.5
```

### Possible Issues

- With any NaN and no `{ skipNaN: true }`, every field except `nobs` is NaN.

## See Also

[`iqr`](../i-l/iqr.md), [`zscore`](../w-z/zscore.md), and [`skewness`](../s/skewness.md) / [`kurtosis`](../i-l/kurtosis.md).
