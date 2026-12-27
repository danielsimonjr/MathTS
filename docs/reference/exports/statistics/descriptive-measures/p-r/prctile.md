# prctile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/quantile-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/quantile-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
prctile(x: NumericSequence, p: number, opts?: PrctileOptions): number
prctile(x: NumericSequence, p: readonly number[] | Float64Array, opts?: PrctileOptions): number[]
prctile(x: NumericMatrix2D, p: number | readonly number[] | Float64Array, opts?: PrctileOptions): number | number[] | number[][]
```

**See Also:** [`InterquartileRange`](../i-l/InterquartileRange.md) · [`Quartiles`](Quartiles.md) · [`median_abs_deviation`](../m-o/median_abs_deviation.md) · [`percentileofscore`](percentileofscore.md) · [`quantile`](quantile.md) · [`trimmean`](../t-v/trimmean.md) · [`wolframQuantile`](../w-z/wolframQuantile.md)
<!-- END GENERATED -->

Percentile of a sample on the `[0, 100]` scale (`prctile` parity).

## Details

- `p` is a percentile or an array of them in `[0, 100]`; a scalar gives a scalar.
- The default method is `'hazen'` (MATLAB's midpoint rule); `{ method }` also takes the other NumPy method names or a Hyndman-Fan type number 1 to 9.
- `{ dim }`/`{ axis }` reduces a 2D input; the NaN flag defaults to `'omitnan'`.

## Examples

### Basic Examples

```ts
prctile([1, 2, 3, 4, 5], 50); // => 3
prctile([1, 2, 3, 4, 5], [10, 90]); // => [1, 5]
```

## See Also

[`quantile`](quantile.md) works on the `[0, 1]` probability scale.
