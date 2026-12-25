# siegelSlopes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/robust-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/robust-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
siegelSlopes(x: Vec, y: Vec): { slope: number; intercept: number; }
```

**See Also:** [`gstd`](../g-k/gstd.md) · [`gzscore`](../g-k/gzscore.md) · [`partialCorrelation`](../p-r/partialCorrelation.md) · [`pmean`](../p-r/pmean.md) · [`theilSen`](../t-x/theilSen.md)
<!-- END GENERATED -->

Siegel repeated-medians estimator of a linear fit.

## Details

- The slope is the median over every point `i` of the median of the slopes from point `i` to every other point with distinct `x`; the intercept is the median of `y - slope*x`. This gives high breakdown resistance.
- Two equal-`x` points contribute nothing; every `x` equal throws a `RangeError`.
- Fewer than 2 points, or a length mismatch, throw a `RangeError`; `NaN` inputs give `NaN` fields.
- Siegel costs one median pass per point over the pairwise slopes, so it is the costlier pass next to Theil-Sen; use it when outliers matter more than runtime.

## Examples

### Basic Examples

```ts
siegelSlopes([1, 2, 3, 4], [2, 4, 6, 8]); // => { slope: 2, intercept: 0 }
siegelSlopes([1, 2, 3, 4], [2.1, 3.9, 6.2, 7.8]); // => { slope: 1.925, intercept: 0.1375 }
```

## See Also

[`theilSen`](../t-x/theilSen.md) is the pairwise-median estimator the repeated-median refines.
