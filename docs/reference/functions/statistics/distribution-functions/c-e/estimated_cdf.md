# estimated_cdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/descriptive-p2-distributions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/descriptive-p2-distributions.ts)

**Surfaces:** functions export

**Usage**

```ts
estimated_cdf(sample: DistNumericSeq | CensoredSample): EstimatedCdfResult
```

**See Also:** [`CriticalityFailureImportance`](CriticalityFailureImportance.md) · [`CriticalitySuccessImportance`](CriticalitySuccessImportance.md) · [`FussellVeselyImportance`](../f-k/FussellVeselyImportance.md) · [`ImprovementImportance`](../f-k/ImprovementImportance.md) · [`RiskAchievementImportance`](../r-w/RiskAchievementImportance.md) · [`RiskReductionImportance`](../r-w/RiskReductionImportance.md) · [`StructuralImportance`](../r-w/StructuralImportance.md) · [`differential_entropy`](differential_entropy.md)
<!-- END GENERATED -->

Empirical or Kaplan-Meier estimated CDF (`scipy.stats.ecdf` parity).

## Details

- Returns `{ quantiles, probabilities }`, the step function of the sample; with right-censored input `{ uncensored, right }` the Kaplan-Meier estimator applies.
- `quantiles` are the distinct sample values in ascending order and `probabilities` the cumulative fractions at each.

## Examples

### Basic Examples

```ts
const ec = estimated_cdf([1, 2, 2, 3]);
ec.quantiles; // => [1, 2, 3]
ec.probabilities; // => [0.25, 0.75, 1]
```

## See Also

[`sigmaclip`](../../descriptive-measures/s/sigmaclip.md) removes outliers before fitting an empirical CDF.
