# theilSen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/robust-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/robust-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
theilSen(x: Vec, y: Vec): { slope: number; intercept: number; }
```

**See Also:** [`gstd`](../g-k/gstd.md) · [`gzscore`](../g-k/gzscore.md) · [`partialCorrelation`](../p-r/partialCorrelation.md) · [`pmean`](../p-r/pmean.md) · [`siegelSlopes`](../s/siegelSlopes.md)
<!-- END GENERATED -->

Theil-Sen estimator: the median of all pairwise slopes, with the matching intercept.

## Details

- `theilSen(x, y)` takes the median of `(y_j - y_i)/(x_j - x_i)` over every pair with distinct `x`, duplicate-x pairs skipped, and returns `{ slope, intercept }` with `intercept = median(y) - slope * median(x)`.
- All `x` equal throws a `RangeError`; fewer than 2 points or a length mismatch throw a `RangeError`; `NaN` inputs give `NaN` fields.

## Examples

### Basic Examples

```ts
theilSen([1, 2, 3, 4], [2, 4, 6, 8]); // => { slope: 2, intercept: 0 }
theilSen([1, 2, 3, 4], [2.1, 3.9, 6.2, 7.8]); // => { slope: 1.925, intercept: 0.2375 }
```

## See Also

[`siegelSlopes`](../s/siegelSlopes.md) repeats the medians for a higher breakdown; [`linregress`](../../correlation-measures/a-l/linregress.md) is the least-squares baseline.
