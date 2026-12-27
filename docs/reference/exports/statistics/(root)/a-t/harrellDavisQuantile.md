# harrellDavisQuantile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/quantile-numpy-methods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/quantile-numpy-methods.ts)

**Surfaces:** package root

**Usage**

```ts
harrellDavisQuantile(sorted: ArrayLike<number>, p: number): number
```

**See Also:** [`assertNumpyQuantileMethod`](assertNumpyQuantileMethod.md) · [`assertQuantileParams`](assertQuantileParams.md) · [`blendNumber`](blendNumber.md) · [`orderStatistics`](orderStatistics.md) · [`parseQuantileThirdArg`](parseQuantileThirdArg.md) · [`quantileOfSorted`](quantileOfSorted.md) · [`quantileOfUnsorted`](quantileOfUnsorted.md) · [`quantilePlan`](quantilePlan.md)
<!-- END GENERATED -->

Harrell–Davis quantile estimator, the `scipy.stats.quantile(..., method='harrell-davis')` recipe: a weighted average of the whole order-statistic list.

## Details

- `sorted` holds the values in ascending order. The estimator is `sum_{i=1}^n (I_{i/n}(a, b) - I_{(i-1)/n}(a, b)) * x_(i)` with the beta-CDF weights `I` at `a = (n+1)p` and `b = (n+1)(1-p)`; the kernel is `betaincScalar` of core.
- A weight of 1 sits on the first observation at `p = 0` and on the last at `p = 1`, so the estimator returns the minimum and the maximum there.
- A NaN probability returns NaN. A probability outside `[0, 1]` and an empty sample throw `N/prob must be non-negative` and `Cannot calculate quantile of an empty sequence`.

## Examples

### Basic Examples

```ts
harrellDavisQuantile([2, 4, 6, 8, 10], 0.5); // => 6
harrellDavisQuantile([2, 4, 6, 8, 10], 0.25); // => 3.5398488286286645
harrellDavisQuantile([2, 4, 6, 8, 10], 0); // => 2
harrellDavisQuantile([2, 4, 6, 8, 10], 1); // => 10
```

## See Also

[`quantileOfSorted`](quantileOfSorted.md) dispatches `'harrell-davis'` here, and the other methods take the two-order-statistic route of [`quantilePlan`](quantilePlan.md).
