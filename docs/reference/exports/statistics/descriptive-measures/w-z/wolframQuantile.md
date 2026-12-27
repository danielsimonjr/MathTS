# wolframQuantile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/quantile-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/quantile-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
wolframQuantile(sorted: ArrayLike<number>, q: number, params: WolframQuantileParams): number
```

**See Also:** [`InterquartileRange`](../i-l/InterquartileRange.md) · [`Quartiles`](../p-r/Quartiles.md) · [`median_abs_deviation`](../m-o/median_abs_deviation.md) · [`percentileofscore`](../p-r/percentileofscore.md) · [`prctile`](../p-r/prctile.md) · [`quantile`](../p-r/quantile.md) · [`trimmean`](../t-v/trimmean.md)
<!-- END GENERATED -->

Evaluate the Wolfram parameterized quantile `Quantile[data, q, [[a, b], [c, d]]]`.

## Details

- For sorted data `s[1..n]`, the position is `k = a + (n + b)·q`.
- An integer `k` in `[1, n]` returns `s[k]`; otherwise the interpolation is `s[⌊k⌋] + (s[⌈k⌉] − s[⌊k⌋])·(c + d·(k − ⌊k⌋))` with out-of-range indices clamped to `[1, n]`.
- `sorted` expects the data already ascending.

## Examples

### Basic Examples

```ts
wolframQuantile([1, 2, 3, 4, 5], 0.25, [
  [0.5, 0],
  [0, 1],
]); // => 1.75
```

## See Also

[`quantile`](../p-r/quantile.md) exposes the same definition through `{ params }`.
