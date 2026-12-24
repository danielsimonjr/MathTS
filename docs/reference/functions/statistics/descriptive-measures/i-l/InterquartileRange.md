# InterquartileRange

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/quantile-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/quantile-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
InterquartileRange(x: NumericSequence | Distribution, paramsOrOpts?: WolframQuantileParams | QuartilesOptions): number
InterquartileRange(x: NumericMatrix2D, paramsOrOpts?: WolframQuantileParams | QuartilesOptions): number[]
```

**See Also:** [`Quartiles`](../p-r/Quartiles.md) · [`median_abs_deviation`](../m-o/median_abs_deviation.md) · [`percentileofscore`](../p-r/percentileofscore.md) · [`prctile`](../p-r/prctile.md) · [`quantile`](../p-r/quantile.md) · [`trimmean`](../t-v/trimmean.md) · [`wolframQuantile`](../w-z/wolframQuantile.md)
<!-- END GENERATED -->

Interquartile range of a sample: `Q₃ − Q₁` (`InterquartileRange` parity).

## Details

- The quartiles use Wolfram's default quantile matrix `[[0.5, 0], [0, 1]]` unless `{ params }` or a NumPy `{ method }` overrides them.
- Accepts a vector, a 2D matrix (column-wise), or a distribution object.

## Examples

### Basic Examples

```ts
InterquartileRange([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); // => 5
```

## See Also

[`Quartiles`](../p-r/Quartiles.md) returns the three quantiles, and [`iqr`](../i-l/iqr.md) follows the SciPy options instead.
