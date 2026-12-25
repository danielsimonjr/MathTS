# quantileOfUnsorted

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/quantile-numpy-methods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/quantile-numpy-methods.ts)

**Surfaces:** package root

**Usage**

```ts
quantileOfUnsorted(work: Float64Array, p: number, method: NumpyQuantileMethod, params?: QuantileParams): number
```

**See Also:** [`assertNumpyQuantileMethod`](assertNumpyQuantileMethod.md) · [`assertQuantileParams`](assertQuantileParams.md) · [`blendNumber`](blendNumber.md) · [`harrellDavisQuantile`](harrellDavisQuantile.md) · [`orderStatistics`](orderStatistics.md) · [`parseQuantileThirdArg`](parseQuantileThirdArg.md) · [`quantileOfSorted`](quantileOfSorted.md) · [`quantilePlan`](quantilePlan.md)
<!-- END GENERATED -->

Quantile of an unsorted `Float64Array` by selection, not by a full sort — the `median` route (`O(n)`, except `'harrell-davis'`).

## Details

- `work` holds no NaN and is reordered in place by the selection, so a caller that needs its copy passes a copy. The returned value is the same as [`quantileOfSorted`](quantileOfSorted.md)'s on the ascending order of the same values.
- A `'harrell-davis'` call (without `params`) sorts `work` first, because the estimator weights every order statistic, and then dispatches to [`harrellDavisQuantile`](harrellDavisQuantile.md). Any other method selects only the two order statistics the plan names through [`orderStatistics`](orderStatistics.md) and blends them with [`blendNumber`](blendNumber.md).
- `params` (Wolfram `[[a, b], [c, d]]`, validated by [`assertQuantileParams`](assertQuantileParams.md)) overrides `method`, as on [`quantileOfSorted`](quantileOfSorted.md).
- A NaN probability returns NaN. A probability outside `[0, 1]` and an empty sample throw.

## Examples

### Basic Examples

```ts
const workU = Float64Array.from([5, 1, 9, 3, 7]);
quantileOfUnsorted(workU, 0.5, 'linear'); // => 5
quantileOfUnsorted(workU, 0.75, 'linear'); // => 7
const workH = Float64Array.from([2, 4, 6, 8, 10]);
quantileOfUnsorted(workH, 0.25, 'harrell-davis'); // => 3.5398488286286645
```

## See Also

[`quantileOfSorted`](quantileOfSorted.md) is the entry point for data that is already in ascending order, and [`orderStatistics`](orderStatistics.md) is the two-order-statistic reader the selection leaves.
