# statsLog

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/descriptive-p2-distributions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/descriptive-p2-distributions.ts)

**Surfaces:** functions export

**Usage**

```ts
statsLog(dist: Distribution | ExtendedDistribution): ExtendedDistribution
```

**See Also:** [`CriticalityFailureImportance`](../c-e/CriticalityFailureImportance.md) · [`CriticalitySuccessImportance`](../c-e/CriticalitySuccessImportance.md) · [`FussellVeselyImportance`](../f-k/FussellVeselyImportance.md) · [`ImprovementImportance`](../f-k/ImprovementImportance.md) · [`RiskAchievementImportance`](RiskAchievementImportance.md) · [`RiskReductionImportance`](RiskReductionImportance.md) · [`StructuralImportance`](StructuralImportance.md) · [`differential_entropy`](../c-e/differential_entropy.md)
<!-- END GENERATED -->

Natural-logarithm transform `Y = ln(X)` of a positive-support random variable (`scipy.stats.log` parity).

## Details

- `pdf(y) = pdf(e^y)·e^y`, `quantile(p) = ln(quantile(p))`.
- The source must have positive support (`cdf(0) === 0`) or the call throws.

## Examples

### Basic Examples

```ts
statsLog(exponentialDist(1)).cdf(1); // => 0.9340119641546875
```

## See Also

[`rvLog`](rvLog.md) is the alias and [`statsExp`](statsExp.md) the inverse transform.
