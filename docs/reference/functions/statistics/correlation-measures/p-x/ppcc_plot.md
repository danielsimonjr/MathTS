# ppcc_plot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/descriptive-p2-association.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/descriptive-p2-association.ts)

**Surfaces:** functions export

**Usage**

```ts
ppcc_plot(x: AssocNumericSeq, a: number, b: number, opts?: PpccPlotOptions): PpccPlotResult
```

**See Also:** [`GoodmanKruskalGamma`](../a-n/GoodmanKruskalGamma.md) · [`HoeffdingD`](../a-n/HoeffdingD.md) · [`PillaiTrace`](PillaiTrace.md) · [`contingtbl`](../a-n/contingtbl.md) · [`kendltau`](../a-n/kendltau.md) · [`kendltau2`](../a-n/kendltau2.md) · [`kendtau`](../a-n/kendtau.md) · [`kendtau2`](../a-n/kendtau2.md)
<!-- END GENERATED -->

Probability plot correlation coefficient over a shape grid (the SciPy name).

## Details

- `ppcc_plot(x, a, b, opts?)` evaluates the PPCC of the 'tukeylambda' family (or the given `dist`) at `N` (default 80) shapes between `a` and `b`; the result is `{ shapes, ppcc }`.

## Examples

### Basic Examples

```ts
ppcc_plot([1, 2, 3, 4, 8], -1, 1).shapes.length; // => 80
```

## See Also

{ppcc_max@correlation-measures} finds the best shape; {probplot@correlation-measures} draws the fixed-shape plot.
