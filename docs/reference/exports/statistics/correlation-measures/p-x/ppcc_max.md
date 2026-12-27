# ppcc_max

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/descriptive-p2-association.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/descriptive-p2-association.ts)

**Surfaces:** functions export

**Usage**

```ts
ppcc_max(x: AssocNumericSeq, opts?: PpccMaxOptions): number
```

**See Also:** [`GoodmanKruskalGamma`](../a-n/GoodmanKruskalGamma.md) · [`HoeffdingD`](../a-n/HoeffdingD.md) · [`PillaiTrace`](PillaiTrace.md) · [`contingtbl`](../a-n/contingtbl.md) · [`kendltau`](../a-n/kendltau.md) · [`kendltau2`](../a-n/kendltau2.md) · [`kendtau`](../a-n/kendtau.md) · [`kendtau2`](../a-n/kendtau2.md)
<!-- END GENERATED -->

Shape parameter that maximizes the probability plot correlation coefficient.

## Details

- `ppcc_max(x, opts?)` searchs over `brack` (default [0, 1]) in the 'tukeylambda' family (or the given `dist`) with golden-section steps.

## Examples

### Basic Examples

```ts
// The result rests on a golden-section search, so the last digits differ by platform:
// the value is stable once rounded.
Math.round(ppcc_max([1, 2, 3, 4, 8]) * 1e6) / 1e6; // => -0.849854
```

## See Also

[`ppcc_plot`](ppcc_plot.md) sketches the coefficient curve; [`johnsrnd`](../../matlab-procedures/a-t/johnsrnd.md) fits the Johnson quantiles instead.
