# mvsdist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/descriptive-p2-distributions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/descriptive-p2-distributions.ts)

**Surfaces:** functions export

**Usage**

```ts
mvsdist(data: DistNumericSeq): MvsDistResult
```

**See Also:** [`CriticalityFailureImportance`](../c-e/CriticalityFailureImportance.md) · [`CriticalitySuccessImportance`](../c-e/CriticalitySuccessImportance.md) · [`FussellVeselyImportance`](../f-k/FussellVeselyImportance.md) · [`ImprovementImportance`](../f-k/ImprovementImportance.md) · [`RiskAchievementImportance`](../r-w/RiskAchievementImportance.md) · [`RiskReductionImportance`](../r-w/RiskReductionImportance.md) · [`StructuralImportance`](../r-w/StructuralImportance.md) · [`differential_entropy`](../c-e/differential_entropy.md)
<!-- END GENERATED -->

Bayesian posterior parameter distributions of a sample under Jeffreys' prior (`scipy.stats.mvsdist` parity).

## Details

- Returns `{ mean, variance, std }`, each a posterior distribution object; `mean` is a Student-t, `variance` an inverse-gamma, and `std` its square root.
- Needs at least 4 observations for finite variance posterior moments (2 for the mean).

## Examples

### Basic Examples

```ts
mvsdist([1, 2, 3, 4, 5]).mean.mean; // => 3
```

## See Also

[`bayes_mvs`](../../descriptive-measures/a-c/bayes_mvs.md) returns the intervals instead of the posteriors.
