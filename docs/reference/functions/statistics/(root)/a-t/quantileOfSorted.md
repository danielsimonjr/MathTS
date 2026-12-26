# quantileOfSorted

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/quantile-numpy-methods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/quantile-numpy-methods.ts)

**Surfaces:** package root

**Usage**

```ts
quantileOfSorted(sorted: ArrayLike<number>, p: number, method: NumpyQuantileMethod, params?: QuantileParams): number
```

**See Also:** [`assertNumpyQuantileMethod`](assertNumpyQuantileMethod.md) · [`assertQuantileParams`](assertQuantileParams.md) · [`blendNumber`](blendNumber.md) · [`harrellDavisQuantile`](harrellDavisQuantile.md) · [`orderStatistics`](orderStatistics.md) · [`parseQuantileThirdArg`](parseQuantileThirdArg.md) · [`quantileOfUnsorted`](quantileOfUnsorted.md) · [`quantilePlan`](quantilePlan.md)
<!-- END GENERATED -->

Quantile of an already-sorted sample under a NumPy/SciPy `method=` name or Wolfram's 4-parameter rule.

## Details

- `sorted` holds the values in ascending order; the function picks the two order statistics the method names and blends them with [`blendNumber`](blendNumber.md). The input is never reordered.
- `method` is a validated `NumpyQuantileMethod` name; pass it through [`assertNumpyQuantileMethod`](assertNumpyQuantileMethod.md) when it comes from user input. When `params` is set, it overrides `method` entirely and [`quantilePlanFromParams`](quantilePlanFromParams.md) plans the Wolfram `[[a, b], [c, d]]` rule instead.
- `method: 'harrell-davis'` (without `params`) dispatches to [`harrellDavisQuantile`](harrellDavisQuantile.md), which weights every order statistic.
- A NaN probability returns NaN. A probability outside `[0, 1]` and an empty sample throw, as [`quantilePlan`](quantilePlan.md) does.

## Examples

### Basic Examples

```ts
quantileOfSorted([1, 3, 5, 7, 9], 0.5, 'linear'); // => 5
quantileOfSorted([1, 3, 5, 7, 9], 0.25, 'linear'); // => 3
quantileOfSorted([1, 3, 5, 7, 9], 0.5, 'lower'); // => 5
quantileOfSorted([1, 3, 5, 7, 9], 1, 'linear'); // => 9
quantileOfSorted([1, 3, 5, 7, 9], 0.25, 'harrell-davis'); // => 2.5398488286286645
quantileOfSorted([1, 3, 5, 7, 9], 0.5, 'linear', [
  [1, 0],
  [0, 1],
]); // => 6
```

## See Also

[`quantileOfUnsorted`](quantileOfUnsorted.md) selects instead of sorting, and [`quantilePlan`](quantilePlan.md) exposes the two indexes a method names.
