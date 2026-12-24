# trimmean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/quantile-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/quantile-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
trimmean(x: NumericSequence, percent: number, flagOrOpts?: TrimmeanFlag | TrimmeanOptions): number
trimmean(x: NumericMatrix2D, percent: number, flagOrOpts?: TrimmeanFlag | TrimmeanOptions): number[]
```

**See Also:** [`InterquartileRange`](../i-l/InterquartileRange.md) · [`Quartiles`](../p-r/Quartiles.md) · [`median_abs_deviation`](../m-o/median_abs_deviation.md) · [`percentileofscore`](../p-r/percentileofscore.md) · [`prctile`](../p-r/prctile.md) · [`quantile`](../p-r/quantile.md) · [`wolframQuantile`](../w-z/wolframQuantile.md)
<!-- END GENERATED -->

MATLAB trimmed mean: trim `percent` percent of the observations in total (`trimmean` parity).

## Details

- Trims `percent/2` percent from each tail of the sorted data; `percent` is in `[0, 100)`.
- `flag` is `'round'` (default), `'floor'`, or `'weighted'` (weights the two boundary values by the fractional tail count).
- The NaN flag defaults to `'omitnan'` (MATLAB); `'includenan'` propagates NaN.
- `{ dim }`/`{ axis }` reduces a 2D input.

## Examples

### Basic Examples

```ts
trimmean([1, 2, 3, 4, 5, 100], 40); // => 3.5
```

## See Also

[`trimmedMean`](trimmedMean.md) is the SciPy per-tail proportion spelling of the same statistic.
