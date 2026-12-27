# pmean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/robust-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/robust-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
pmean(x: Vec, p: number): number
```

**See Also:** [`gstd`](../g-k/gstd.md) · [`gzscore`](../g-k/gzscore.md) · [`partialCorrelation`](partialCorrelation.md) · [`siegelSlopes`](../s/siegelSlopes.md) · [`theilSen`](../t-x/theilSen.md)
<!-- END GENERATED -->

Power mean `M_p = (Sum x^p / n)^(1/p)`.

## Details

- `p = 1` gives the arithmetic mean, `p = 2` the quadratic mean, `p = -1` the harmonic mean, and `p = 0` the geometric mean.
- A non-integer `p` requires every entry to be positive, and `p = 0` requires entries `>= 0`; violations throw a `RangeError`.
- An odd integer `p` allows negative entries and keeps the sign of the mean.
- An empty sample returns `NaN`.

## Examples

### Basic Examples

```ts
pmean([1, 2, 3, 4], 1); // => 2.5
pmean([1, 2, 3, 4], 2); // => 2.7386127875258306
pmean([1, 2, 3, 4], -1); // => 1.92
pmean([1, 2, 3, 4], 0); // => 2.2133638394006404
```

## See Also

[`gstd`](../g-k/gstd.md) spreads log-scaled samples; [`gzscore`](../g-k/gzscore.md) standardizes them.
