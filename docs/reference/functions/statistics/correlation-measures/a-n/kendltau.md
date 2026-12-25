# kendltau

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/descriptive-p2-association.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/descriptive-p2-association.ts)

**Surfaces:** functions export

**Usage**

```ts
kendltau(x: AssocNumericSeq, y: AssocNumericSeq, opts?: KendallVariantOptions): number
```

**See Also:** [`GoodmanKruskalGamma`](GoodmanKruskalGamma.md) · [`HoeffdingD`](HoeffdingD.md) · [`PillaiTrace`](../p-x/PillaiTrace.md) · [`contingtbl`](contingtbl.md) · [`kendltau2`](kendltau2.md) · [`kendtau`](kendtau.md) · [`kendtau2`](kendtau2.md) · [`pareto`](../p-x/pareto.md)
<!-- END GENERATED -->

Kendall's tau with the variant selector (the Mathcad name).

## Details

- `kendltau(x, y, opts?)` returns the coefficient of variant 'b' (default), 'a' or 'c'.

## Examples

### Basic Examples

```ts
kendltau([1, 2, 3, 4, 5], [2, 4, 5, 8, 10]); // => 1
```

## See Also

{kendtau@correlation-measures} is the alias; {kendltau2@correlation-measures} adds the z statistic.
