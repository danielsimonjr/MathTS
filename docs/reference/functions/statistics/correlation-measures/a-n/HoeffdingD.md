# HoeffdingD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/descriptive-p2-association.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/descriptive-p2-association.ts)

**Surfaces:** functions export

**Usage**

```ts
HoeffdingD(a: AssocNumericSeq, b: AssocNumericSeq): number
HoeffdingD(a: AssocNumericMatrix, b?: AssocNumericMatrix): number[][]
```

**See Also:** [`GoodmanKruskalGamma`](GoodmanKruskalGamma.md) · [`PillaiTrace`](../p-x/PillaiTrace.md) · [`contingtbl`](contingtbl.md) · [`kendltau`](kendltau.md) · [`kendltau2`](kendltau2.md) · [`kendtau`](kendtau.md) · [`kendtau2`](kendtau2.md) · [`pareto`](../p-x/pareto.md)
<!-- END GENERATED -->

Hoeffding's D dependence statistic (the Wolfram name).

## Details

- `HoeffdingD(a, b)` detects linear, monotonic and non-monotonic dependence; at least 5 observations are needed.

## Examples

### Basic Examples

```ts
HoeffdingD([1, 2, 3, 4, 5, 6, 7, 8], [1, 3, 2, 5, 4, 7, 6, 8]); // => 0.32142857142857145
```

## See Also

{hoeffdingDTest@correlation-measures} adds the p-value.
