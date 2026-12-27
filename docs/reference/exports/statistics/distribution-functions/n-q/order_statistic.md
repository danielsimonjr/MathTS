# order_statistic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/descriptive-p2-distributions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/descriptive-p2-distributions.ts)

**Surfaces:** functions export

**Usage**

```ts
order_statistic(dist: Distribution | ExtendedDistribution, r: number, n: number): ExtendedDistribution
```

**See Also:** [`CriticalityFailureImportance`](../c-e/CriticalityFailureImportance.md) · [`CriticalitySuccessImportance`](../c-e/CriticalitySuccessImportance.md) · [`FussellVeselyImportance`](../f-k/FussellVeselyImportance.md) · [`ImprovementImportance`](../f-k/ImprovementImportance.md) · [`RiskAchievementImportance`](../r-w/RiskAchievementImportance.md) · [`RiskReductionImportance`](../r-w/RiskReductionImportance.md) · [`StructuralImportance`](../r-w/StructuralImportance.md) · [`differential_entropy`](../c-e/differential_entropy.md)
<!-- END GENERATED -->

The k-th order statistic distribution of a base distribution (`order statistic` parity).

## Details

- `order_statistic(dist, k, n)` builds the distribution of the k-th smallest of `n` independent draws of `dist`.

## Examples

### Basic Examples

```ts
order_statistic(normalDist(0, 1), 3, 4).mean; // => 0.29701138466302257
```

## See Also

[`estimated_cdf`](../c-e/estimated_cdf.md) ranks a sample instead of a law.
