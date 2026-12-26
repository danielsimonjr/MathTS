# quantilePlan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/quantile-numpy-methods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/quantile-numpy-methods.ts)

**Surfaces:** package root

**Usage**

```ts
quantilePlan<T>(method: NumpyQuantileMethod, n: number, p: T, ar: QuantileArith<T>): QuantilePlan<T>
```

**See Also:** [`assertNumpyQuantileMethod`](assertNumpyQuantileMethod.md) · [`assertQuantileParams`](assertQuantileParams.md) · [`blendNumber`](blendNumber.md) · [`harrellDavisQuantile`](harrellDavisQuantile.md) · [`orderStatistics`](orderStatistics.md) · [`parseQuantileThirdArg`](parseQuantileThirdArg.md) · [`quantileOfSorted`](quantileOfSorted.md) · [`quantileOfUnsorted`](quantileOfUnsorted.md)
<!-- END GENERATED -->

Finds the order statistics and interpolation weight for a quantile of a sample of size `n` under a named NumPy or SciPy method.

## Details

- The result `{ leftIdx, rightIdx, gamma }` names 0-based indexes into an ascending sample and the weight of the right observation. When `leftIdx === rightIdx`, the quantile is one observation and `gamma` is 0.
- Works through a `QuantileArith` (`NUMBER_ARITH` or a BigNumber arithmetic), so a `number` probability gives the float indexes of NumPy and a BigNumber probability the exact decimal indexes from the same recipe.
- Throws `Cannot calculate quantile of an empty sequence` when `n` is 0 and `N/prob must be non-negative` when the probability is outside `[0, 1]`. A NaN probability is the caller's to handle.
- Discrete methods (`lower`, `higher`, `nearest`, `midpoint`, `inverted_cdf`, `closest_observation`, the three `round_*`) clip their index to the sample; continuous methods blend two neighbours, with an index at or beyond an end clipped to the boundary observation.
- `nearest` and `round_nearest` round half to even, as `np.around` does.
- `harrell-davis` is not planned here: [`harrellDavisQuantile`](harrellDavisQuantile.md) weights every order statistic instead.

## Examples

### Basic Examples

```ts
quantilePlan('linear', 5, 0.5, NUMBER_ARITH); // => {"leftIdx":2,"rightIdx":2,"gamma":0}
quantilePlan('midpoint', 4, 0.5, NUMBER_ARITH); // => {"leftIdx":1,"rightIdx":2,"gamma":0.5}
quantilePlan('lower', 5, 0.5, NUMBER_ARITH); // => {"leftIdx":2,"rightIdx":2,"gamma":0}
```

### Properties and Relations

For four sorted values the first quartile lies three quarters of the way from the first observation to the second.

```ts
const data = [2, 6, 7, 8];
const { leftIdx, rightIdx, gamma } = quantilePlan('linear', data.length, 0.25, NUMBER_ARITH);
data[leftIdx] + gamma * (data[rightIdx] - data[leftIdx]); // => 5
quantileOfSorted(data, 0.25, 'linear'); // => 5
```

## See Also

[`quantileOfSorted`](quantileOfSorted.md) and [`quantileOfUnsorted`](quantileOfUnsorted.md) read the plan's indexes, and [`quantilePlanFromParams`](quantilePlanFromParams.md) plans Wolfram's 4-parameter rule instead of a named method.
