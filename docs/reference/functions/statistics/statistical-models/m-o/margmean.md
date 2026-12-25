# margmean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/anova-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/anova-models.ts)

**Surfaces:** functions export

**Usage**

```ts
margmean(model: AnovanResult, factorIndices: number | readonly number[], opts?: MargmeanOptions): MarginalMeanEntry[]
```

**See Also:** [`anovan`](../a-c/anovan.md) · [`coeftest`](../a-c/coeftest-2.md) · [`dummyvar`](../d-e/dummyvar.md) · [`groupmeans`](../g-k/groupmeans.md) · [`varianceComponent`](../t-x/varianceComponent.md)
<!-- END GENERATED -->

Estimated marginal means of an ANOVA model.

## Details

- `margmean(model, factorIndices, opts?)` fixes the factors at `factorIndices` (a 0-based index or list over the model's factors) and averages the fitted response over the others, returning one `MarginalMeanEntry` per level combination: `{ levels, mean, stdErr, lower, upper }` at `opts`'s `confidenceLevel` (default `0.95`).

## Examples

### Basic Examples

```ts
const r = anovan([1, 2, 5, 6], [[0, 0, 1, 1]]);
[
  Math.round(margmean(r, 0)[0].mean * 1e12) / 1e12,
  Math.round(margmean(r, 0)[1].mean * 1e12) / 1e12,
];
// => [1.5, 5.5]
```

## See Also

[`groupmeans`](../g-k/groupmeans.md) uses the raw observations instead of the fit.
