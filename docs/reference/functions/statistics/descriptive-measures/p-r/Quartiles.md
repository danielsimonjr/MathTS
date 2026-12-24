# Quartiles

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/quantile-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/quantile-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
Quartiles(x: NumericSequence | Distribution, paramsOrOpts?: WolframQuantileParams | QuartilesOptions): [number, number, number]
Quartiles(x: NumericMatrix2D, paramsOrOpts?: WolframQuantileParams | QuartilesOptions): [number, number, number][]
```

**See Also:** [`InterquartileRange`](../i-l/InterquartileRange.md) · [`median_abs_deviation`](../m-o/median_abs_deviation.md) · [`percentileofscore`](percentileofscore.md) · [`prctile`](prctile.md) · [`quantile`](quantile.md) · [`trimmean`](../t-v/trimmean.md) · [`wolframQuantile`](../w-z/wolframQuantile.md)
<!-- END GENERATED -->

The quartiles `[Q₁, Q₂, Q₃]` of a sample (`Quartiles` parity).

## Details

- The quartiles use Wolfram's default quantile matrix `[[0.5, 0], [0, 1]]` unless `{ params }` or a NumPy `{ method }` overrides them.
- Accepts a vector, a 2D matrix (column-wise), or a distribution object.

## Examples

### Basic Examples

```ts
Quartiles([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); // => [3, 5.5, 8]
```

## See Also

[`InterquartileRange`](../i-l/InterquartileRange.md) and [`QuartileDeviation`](../p-r/QuartileDeviation.md).
