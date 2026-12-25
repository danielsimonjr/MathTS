# probplot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/descriptive-p2-association.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/descriptive-p2-association.ts)

**Surfaces:** functions export

**Usage**

```ts
probplot(x: AssocNumericSeq, opts?: ProbPlotOptions): ProbPlotResult
```

**See Also:** [`GoodmanKruskalGamma`](../a-n/GoodmanKruskalGamma.md) · [`HoeffdingD`](../a-n/HoeffdingD.md) · [`PillaiTrace`](PillaiTrace.md) · [`contingtbl`](../a-n/contingtbl.md) · [`kendltau`](../a-n/kendltau.md) · [`kendltau2`](../a-n/kendltau2.md) · [`kendtau`](../a-n/kendtau.md) · [`kendtau2`](../a-n/kendtau2.md)
<!-- END GENERATED -->

Probability plot coordinates with Filliben's medians (the SciPy name).

## Details

- `probplot(x, opts?)` pairs the sorted sample (`osr`) with the order-statistic medians through the inverse CDF of `dist` (default 'norm'), and fits the line unless `fit: false`; `sparams` parameterizes the law.

## Examples

### Basic Examples

```ts
const r = probplot([1, 2, 3, 4, 5]);
r.osr; // => [1, 2, 3, 4, 5]
r.r; // => 0.9983523729245841
```

## See Also

{qqplot@correlation-measures} plots two samples; {ppcc_max@correlation-measures} fits the shape.
