# directional_stats

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/descriptive-p2-distributions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/descriptive-p2-distributions.ts)

**Surfaces:** functions export

**Usage**

```ts
directional_stats(samples: readonly (readonly number[] | Float64Array)[], opts?: DirectionalStatsOptions): DirectionalStatsResult
```

**See Also:** [`CriticalityFailureImportance`](CriticalityFailureImportance.md) · [`CriticalitySuccessImportance`](CriticalitySuccessImportance.md) · [`FussellVeselyImportance`](../f-k/FussellVeselyImportance.md) · [`ImprovementImportance`](../f-k/ImprovementImportance.md) · [`RiskAchievementImportance`](../r-w/RiskAchievementImportance.md) · [`RiskReductionImportance`](../r-w/RiskReductionImportance.md) · [`StructuralImportance`](../r-w/StructuralImportance.md) · [`differential_entropy`](differential_entropy.md)
<!-- END GENERATED -->

Directional summary statistics of unit-sphere vector samples (`scipy.stats.directional_stats` parity).

## Details

- Returns `{ meanDirection, meanResultantLength }`; the mean direction is the normalized resultant vector and the mean resultant length measures concentration (1 = perfectly aligned, 0 = no preferred direction).

## Examples

### Basic Examples

```ts
const d = directional_stats([
  [1, 0],
  [1, 0],
  [2, 0],
]);
d.meanDirection; // => [1, 0]
d.meanResultantLength; // => 1
```
