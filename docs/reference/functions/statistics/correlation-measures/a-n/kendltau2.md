# kendltau2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/descriptive-p2-association.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/descriptive-p2-association.ts)

**Surfaces:** functions export

**Usage**

```ts
kendltau2(x: AssocNumericSeq, y: AssocNumericSeq, opts?: KendallVariantOptions): KendallTau2Result
```

**See Also:** [`GoodmanKruskalGamma`](GoodmanKruskalGamma.md) · [`HoeffdingD`](HoeffdingD.md) · [`PillaiTrace`](../p-x/PillaiTrace.md) · [`contingtbl`](contingtbl.md) · [`kendltau`](kendltau.md) · [`kendtau`](kendtau.md) · [`kendtau2`](kendtau2.md) · [`pareto`](../p-x/pareto.md)
<!-- END GENERATED -->

Kendall's tau with the z statistic and two-sided p-value (the Mathcad name).

## Details

- `kendltau2(x, y, opts?)` returns `{ tau, z, pValue, concordant, discordant, variant }`.

## Examples

### Basic Examples

```ts
kendltau2([1, 2, 3, 4, 5], [2, 4, 5, 8, 10]).tau; // => 1
```

## See Also

{kendtau2@correlation-measures} is the alias; {kendalltau@correlation-measures} is the SciPy form.
