# median_abs_deviation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/quantile-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/quantile-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
median_abs_deviation(x: NumericSequence, opts?: MedianAbsDeviationOptions): number
median_abs_deviation(x: NumericMatrix2D, opts?: MedianAbsDeviationOptions): number | number[]
```

**See Also:** [`InterquartileRange`](../i-l/InterquartileRange.md) · [`Quartiles`](../p-r/Quartiles.md) · [`percentileofscore`](../p-r/percentileofscore.md) · [`prctile`](../p-r/prctile.md) · [`quantile`](../p-r/quantile.md) · [`trimmean`](../t-v/trimmean.md) · [`wolframQuantile`](../w-z/wolframQuantile.md)
<!-- END GENERATED -->

Median absolute deviation of a sample (`scipy.stats.median_abs_deviation` parity).

## Details

- Computes `median(|x − center|) / scale`, with `center` `'median'` (default), `'mean'`, or a custom function.
- `scale` is `1` (raw, default) or `'normal'` (`/0.6744897501960817`), or a positive number.
- `{ axis }` reduces a 2D matrix (`0`, `1`, or `null` to flatten); `nanPolicy`/`nan_policy` is `'propagate'` (default), `'omit'`, or `'raise'`.

## Examples

### Basic Examples

```ts
median_abs_deviation([1, 2, 3, 4, 5]); // => 1
median_abs_deviation([1, 2, 3, 4, 5], { scale: 'normal' }); // => 1.482602218505602
```

## See Also

[`BiweightMidvariance`](../_-c/BiweightMidvariance.md) is the smooth robust counterpart.
