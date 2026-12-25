# coeftest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/anova-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/anova-models.ts)

**Surfaces:** functions export

**Usage**

```ts
coeftest(model: AnovaCoefTestModelInput, H?: readonly (readonly number[])[], c?: readonly number[]): AnovaCoefTestResult
```

**See Also:** [`anovan`](anovan.md) · [`dummyvar`](../d-e/dummyvar.md) · [`groupmeans`](../g-k/groupmeans.md) · [`margmean`](../m-o/margmean.md) · [`varianceComponent`](../t-x/varianceComponent.md)
<!-- END GENERATED -->

Coefficient hypothesis test on an ANOVA model: `H' b = c`.

## Details

- `coeftest(model, H?, c?)` tests the restriction `H' b = c` (defaults test all slope terms) on the coefficient vector of an ANOVA result (`anovan`) or a regression model; the result is `{ fStatistic, pValue, df1, df2 }` with the model's error degrees of freedom.

## Examples

### Basic Examples

```ts
const r = anovan([1, 2, 5, 6], [[0, 0, 1, 1]]);
[Math.round(coeftest(r).fStatistic * 1e12) / 1e12, coeftest(r).df2]; // => [32, 2]
```

## See Also

[`coefTest`](coefTest.md) is the general-regression version.
