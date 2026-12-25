# contingtbl

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/descriptive-p2-association.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/descriptive-p2-association.ts)

**Surfaces:** functions export

**Usage**

```ts
contingtbl(xOrMatrix: readonly (string | number)[] | readonly (readonly number[])[], y?: readonly (string | number)[]): ContingTblResult
```

**See Also:** [`GoodmanKruskalGamma`](GoodmanKruskalGamma.md) · [`HoeffdingD`](HoeffdingD.md) · [`PillaiTrace`](../p-x/PillaiTrace.md) · [`kendltau`](kendltau.md) · [`kendltau2`](kendltau2.md) · [`kendtau`](kendtau.md) · [`kendtau2`](kendtau2.md) · [`pareto`](../p-x/pareto.md)
<!-- END GENERATED -->

Contingency table with marginals, chi-square, p-value and Cramer's V (the Mathcad name).

## Details

- `contingtbl(x, y)` tallies the paired raw categories (strings or numbers), and `contingtbl(M)` analyzes an existing count matrix; the result carries the counts, the sorted labels, the row and column marginals, the expected counts, the Pearson chi-square, its p-value and Cramer's V.

## Examples

### Basic Examples

```ts
const t = contingtbl([1, 1, 2, 2], [1, 2, 2, 2]);
t.table; // => [[1, 1], [0, 2]]
t.cramersV; // => 0.5773502691896257
```

## See Also

[`chi2gof`](../../matlab-procedures/a-t/chi2gof.md) is the one-way form.
