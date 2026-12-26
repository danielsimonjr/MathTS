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

Finds the mean direction and concentration of a set of vectors.

## Details

- Each row is a vector of the same dimension, at least two. The default normalizes each row to unit length, so a zero vector raises a `RangeError`.
- `meanDirection` is the direction of the vector average. Its length before the final normalization, `meanResultantLength`, ranges from 0 for cancellation to 1 for perfect alignment of unit vectors.
- With `normalize: false`, input lengths affect the average and its length can exceed 1.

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

### Possible Issues

Opposite unit vectors cancel exactly. No direction can be assigned to their zero resultant.

```ts
const opposite = directional_stats([
  [1, 0],
  [-1, 0],
]);
opposite.meanResultantLength; // => 0
opposite.meanDirection.every(Number.isNaN); // => true
```

## See Also

[`circmean`](../../statistical-inference/a-e/circmean.md) averages angles. [`vonMisesFisherDist`](../../families/t-v/vonMisesFisherDist.md) models directions on a sphere.
