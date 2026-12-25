# relativeRisk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/contingency-tables.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/contingency-tables.ts)

**Surfaces:** functions export

**Usage**

```ts
relativeRisk(exposedCases: number, exposedTotal: number, controlCases: number, controlTotal: number): RelativeRiskResult
```

**See Also:** [`contingencyAssociation`](../a-e/contingencyAssociation.md) · [`contingencyMargins`](../a-e/contingencyMargins.md) · [`crosstab`](../a-e/crosstab.md) · [`expectedFreq`](../a-e/expectedFreq.md) · [`oddsRatio`](../f-q/oddsRatio.md)
<!-- END GENERATED -->

Cohort relative risk with its Katz confidence interval.

## Details

- `relativeRisk(exposedCases, exposedTotal, controlCases, controlTotal)` matches `scipy.stats.contingency.relative_risk`: the relative risk is `(exposedCases / exposedTotal) / (controlCases / controlTotal)`.
- The result carries `relativeRisk` plus the four input counts, and `confidenceInterval(confidenceLevel?)` returns the `{ low, high }` of the Katz log-normal interval.

## Examples

### Basic Examples

```ts
const r = relativeRisk(8, 10, 2, 10);
[r.relativeRisk, r.confidenceInterval().low, r.confidenceInterval().high];
// => [4, 1.1146652871038165, 14.354084750922908]
```

## See Also

[`oddsRatio`](../f-q/oddsRatio.md) measures the odds instead of the risk ratio.
