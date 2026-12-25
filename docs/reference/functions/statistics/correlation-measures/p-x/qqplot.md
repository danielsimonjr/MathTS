# qqplot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/descriptive-p2-association.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/descriptive-p2-association.ts)

**Surfaces:** functions export

**Usage**

```ts
qqplot(x: AssocNumericSeq, yOrDist?: AssocNumericSeq | ProbPlotDistSpec): QqPlotResult
```

**See Also:** [`GoodmanKruskalGamma`](../a-n/GoodmanKruskalGamma.md) · [`HoeffdingD`](../a-n/HoeffdingD.md) · [`PillaiTrace`](PillaiTrace.md) · [`contingtbl`](../a-n/contingtbl.md) · [`kendltau`](../a-n/kendltau.md) · [`kendltau2`](../a-n/kendltau2.md) · [`kendtau`](../a-n/kendtau.md) · [`kendtau2`](../a-n/kendtau2.md)
<!-- END GENERATED -->

Quantile-quantile plot coordinates with the quartile reference line (the Mathcad name).

## Details

- `qqplot(x)` or `qqplot(x, dist)` gives the theoretical-vs-sample coordinates; `qqplot(x, y)` gives the two-sample empirical form (the longer sample interpolates at the shorter one's plotting positions). The result carries `x`, `y`, `slope`, `intercept` and `line`.

## Examples

### Basic Examples

```ts
qqplot([1, 2, 3, 4], [2, 3, 5, 6]).x.length; // => 4
```

## See Also

{probplot@correlation-measures} uses Filliben's medians instead.
