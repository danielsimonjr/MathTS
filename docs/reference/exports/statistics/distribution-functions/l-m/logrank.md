# logrank

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/descriptive-p2-distributions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/descriptive-p2-distributions.ts)

**Surfaces:** functions export

**Usage**

```ts
logrank(x: DistNumericSeq | CensoredSample, y: DistNumericSeq | CensoredSample, opts?: SurvivalLogRankOptions): SurvivalLogRankResult
```

**See Also:** [`CriticalityFailureImportance`](../c-e/CriticalityFailureImportance.md) · [`CriticalitySuccessImportance`](../c-e/CriticalitySuccessImportance.md) · [`FussellVeselyImportance`](../f-k/FussellVeselyImportance.md) · [`ImprovementImportance`](../f-k/ImprovementImportance.md) · [`RiskAchievementImportance`](../r-w/RiskAchievementImportance.md) · [`RiskReductionImportance`](../r-w/RiskReductionImportance.md) · [`StructuralImportance`](../r-w/StructuralImportance.md) · [`differential_entropy`](../c-e/differential_entropy.md)
<!-- END GENERATED -->

Two-sample Mantel-Haenszel log-rank survival test (`scipy.stats.logrank` parity).

## Details

- Accepts uncensored arrays or right-censored `{ uncensored, right }` sample objects.
- Returns `{ statistic, pValue }`; `{ alternative }` is `'two-sided'` (default), `'less'`, or `'greater'`.

## Examples

### Basic Examples

```ts
const l = logrank([1, 2, 3, 4], [5, 6, 7, 8]);
l.statistic; // => 2.7100566072898244
l.pValue; // => 0.006727172585530287
```

## See Also

[`estimated_cdf`](../c-e/estimated_cdf.md) builds the empirical survival curve.
