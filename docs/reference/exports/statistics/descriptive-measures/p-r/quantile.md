# quantile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/quantile-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/quantile-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
quantile(x: NumericSequence | Distribution, q: number, opts?: QuantileOptions): number
quantile(x: NumericSequence | Distribution, q: readonly number[] | Float64Array, opts?: QuantileOptions): number[]
quantile(x: NumericMatrix2D, q: number | readonly number[] | Float64Array, opts?: QuantileOptions): number | number[] | number[][]
```

**See Also:** [`InterquartileRange`](../i-l/InterquartileRange.md) · [`Quartiles`](Quartiles.md) · [`median_abs_deviation`](../m-o/median_abs_deviation.md) · [`percentileofscore`](percentileofscore.md) · [`prctile`](prctile.md) · [`trimmean`](../t-v/trimmean.md) · [`wolframQuantile`](../w-z/wolframQuantile.md)
<!-- END GENERATED -->

Sample or distribution quantiles with NumPy, SciPy, and Wolfram method support (`Quantile` parity).

## Details

- `q` is a probability in `[0, 1]` or an array; a scalar gives a scalar, an array an array.
- `{ method }` is the default `'linear'`, any NumPy method name (including `'harrell-davis'` and the `'round_*'` family), or a Hyndman-Fan type number 1 to 9.
- `{ params }` evaluates the Wolfram `[[a, b], [c, d]]` definition and overrides `method`.
- `{ weights }` must be non-negative and match the sample length; `{ axis }`/`{ dim }` reduces a 2D input; `{ nanPolicy }` / `{ skipNaN }` follow the SciPy policies.

## Examples

### Basic Examples

```ts
quantile([1, 2, 3, 4, 5], 0.5); // => 3
quantile([1, 2, 3, 4, 5], [0.25, 0.75]); // => [2, 4]
quantile([1, 2, 3, 4, 5], 0.5, { method: 'harrell-davis' }); // => 3
```

## See Also

[`prctile`](prctile.md) is the `[0, 100]` scale twin, and [`wolframQuantile`](../w-z/wolframQuantile.md) evaluates the parameterized form directly.
