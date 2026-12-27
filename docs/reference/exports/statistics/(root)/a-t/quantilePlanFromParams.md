# quantilePlanFromParams

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/quantile-numpy-methods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/quantile-numpy-methods.ts)

**Surfaces:** package root

**Usage**

```ts
quantilePlanFromParams<T>(params: QuantileParams, n: number, p: T, ar: QuantileArith<T>): QuantilePlan<T>
```

**See Also:** [`assertNumpyQuantileMethod`](assertNumpyQuantileMethod.md) · [`assertQuantileParams`](assertQuantileParams.md) · [`blendNumber`](blendNumber.md) · [`harrellDavisQuantile`](harrellDavisQuantile.md) · [`orderStatistics`](orderStatistics.md) · [`parseQuantileThirdArg`](parseQuantileThirdArg.md) · [`quantileOfSorted`](quantileOfSorted.md) · [`quantileOfUnsorted`](quantileOfUnsorted.md)
<!-- END GENERATED -->

Plans the quantile of `n` ascending observations at probability `p` under Wolfram's 4-parameter quantile specification `[[a, b], [c, d]]`.

## Details

- For sample size `n` and probability `p` the 1-based position is `r = a + (n + b) * p`; the plan blends the observations at `floor(r)` and `ceil(r)` (both clamped into the sample) with the weight `c + d * (r - floor(r))`.
- A weight of 0 and of 1 collapse the plan onto one observation, as on [`quantilePlan`](quantilePlan.md), and `leftIdx === rightIdx` means the quantile is that observation alone.
- `params` is a `QuantileParams`, validated by [`assertQuantileParams`](assertQuantileParams.md); `quantileSeq` accepts it as its `params` option, which overrides any named method.
- Works through a `QuantileArith`, so a `number` probability and a BigNumber probability follow the same recipe.
- Throws `Cannot calculate quantile of an empty sequence` when `n` is 0 and `N/prob must be non-negative` when the probability is outside `[0, 1]`.

## Examples

### Basic Examples

```ts
quantilePlanFromParams(
  [
    [1, 0],
    [0, 1],
  ],
  5,
  0.5,
  NUMBER_ARITH
); // => {"leftIdx":2,"rightIdx":3,"gamma":0.5}
quantilePlanFromParams(
  [
    [1, 0],
    [0, 1],
  ],
  4,
  0.5,
  NUMBER_ARITH
); // => {"leftIdx":2,"rightIdx":2,"gamma":0}
```

## See Also

[`quantileOfSorted`](quantileOfSorted.md) and [`quantileOfUnsorted`](quantileOfUnsorted.md) accept the same `params` object, and [`quantilePlan`](quantilePlan.md) plans a named method instead.
