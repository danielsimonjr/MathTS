# assertNumpyQuantileMethod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/quantile-numpy-methods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/quantile-numpy-methods.ts)

**Surfaces:** package root

**Usage**

```ts
assertNumpyQuantileMethod(mode: string): NumpyQuantileMethod
```

**See Also:** [`assertQuantileParams`](assertQuantileParams.md) · [`blendNumber`](blendNumber.md) · [`harrellDavisQuantile`](harrellDavisQuantile.md) · [`orderStatistics`](orderStatistics.md) · [`parseQuantileThirdArg`](parseQuantileThirdArg.md) · [`quantileOfSorted`](quantileOfSorted.md) · [`quantileOfUnsorted`](quantileOfUnsorted.md) · [`quantilePlan`](quantilePlan.md)
<!-- END GENERATED -->

Validates a quantile `method=` string and returns the canonical `NumpyQuantileMethod`.

## Details

- Accepts the 17 NumPy/SciPy method names (`linear`, `lower`, `higher`, `nearest`, `midpoint`, `inverted_cdf`, `averaged_inverted_cdf`, `closest_observation`, `interpolated_inverted_cdf`, `hazen`, `weibull`, `median_unbiased`, `normal_unbiased`, `harrell-davis`, `round_outward`, `round_inward`, `round_nearest`), one per recipe of [`quantilePlan`](quantilePlan.md).
- Two legacy aliases map in: `inclusive` (the Excel PERCENTILE.INC spelling) returns `linear` and `exclusive` (PERCENTILE.EXC) returns `weibull`.
- An unknown name throws `Unknown quantile interpolation mode "<mode>". Expected one of: …` with the full list, so the error names every accepted value.

## Examples

### Basic Examples

```ts
assertNumpyQuantileMethod('weibull'); // => 'weibull'
assertNumpyQuantileMethod('inclusive'); // => 'linear'
assertNumpyQuantileMethod('exclusive'); // => 'weibull'
```

## See Also

[`parseQuantileThirdArg`](parseQuantileThirdArg.md) applies this to the [`quantileSeq`](../../api-bindings/b-s/quantileSeq.md) arguments, and [`quantilePlan`](quantilePlan.md) consumes the canonical name.
