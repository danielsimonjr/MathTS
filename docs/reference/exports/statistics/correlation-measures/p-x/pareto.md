# pareto

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/descriptive-p2-association.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/descriptive-p2-association.ts)

**Surfaces:** functions export

**Usage**

```ts
pareto(data: readonly (string | number)[] | Float64Array, labels?: readonly (string | number)[]): ParetoResult
```

**See Also:** [`GoodmanKruskalGamma`](../a-n/GoodmanKruskalGamma.md) · [`HoeffdingD`](../a-n/HoeffdingD.md) · [`PillaiTrace`](PillaiTrace.md) · [`contingtbl`](../a-n/contingtbl.md) · [`kendltau`](../a-n/kendltau.md) · [`kendltau2`](../a-n/kendltau2.md) · [`kendtau`](../a-n/kendtau.md) · [`kendtau2`](../a-n/kendtau2.md)
<!-- END GENERATED -->

Pareto summary of frequencies sorted in descending order (the Mathcad name).

## Details

- `pareto(counts, labels?)` sorts the given values with their labels, and `pareto(categories)` tallies a raw categorical vector; the result carries the descending `labels`, `counts`, `proportions` and their cumulatives, plus the 80/20 cut.

## Examples

### Basic Examples

```ts
pareto([3, 1, 2]).labels; // => [0, 2, 1]
```

## See Also

[`contingtbl`](../a-n/contingtbl.md) tables the categories instead.
