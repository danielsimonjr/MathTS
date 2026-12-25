# anovan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/anova-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/anova-models.ts)

**Surfaces:** functions export

**Usage**

```ts
anovan(yInput: Vec | VectorMatrix, factorsInput: readonly (readonly FactorLabel[])[], opts?: AnovanOptions): AnovanResult
```

**See Also:** [`coeftest`](coeftest-2.md) · [`dummyvar`](../d-e/dummyvar.md) · [`groupmeans`](../g-k/groupmeans.md) · [`margmean`](../m-o/margmean.md) · [`varianceComponent`](../t-x/varianceComponent.md)
<!-- END GENERATED -->

N-way analysis of variance over categorical factors.

## Details

- `anovan(y, factors, opts?)` reads the response vector `y` and one factor vector per axis (`FactorLabel` numbers or strings) and returns `{ pValues, table, ssType, sse, dfError, mse, designMatrix, coefficients, residuals, factorLevels, varnames, terms }`: the per-factor p-values and the full ANOVA table (rows for each source plus Error and Total), with `opts.ssType` selecting the sum-of-squares type (default `3`).
- `opts` also carries the random-factor list, interaction order and the design-model string, following `AnovanOptions`.

## Examples

### Basic Examples

```ts
const r = anovan([1, 2, 5, 6], [[0, 0, 1, 1]]);
[Math.round(r.table[0].fStatistic * 1e12) / 1e12, r.dfError]; // => [32, 2]
```

## See Also

[`groupmeans`](../g-k/groupmeans.md) and [`margmean`](../m-o/margmean.md) read the factor effects, and [`coeftest-2`](coeftest-2.md) tests its coefficients.
