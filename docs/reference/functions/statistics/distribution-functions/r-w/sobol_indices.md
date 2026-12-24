# sobol_indices

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/descriptive-p2-distributions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/descriptive-p2-distributions.ts)

**Surfaces:** functions export

**Usage**

```ts
sobol_indices(func: (x: readonly number[]) => number, dists: readonly (Distribution | ExtendedDistribution)[], opts?: SobolIndicesOptions): SobolIndicesResult
```

**See Also:** [`CriticalityFailureImportance`](../c-e/CriticalityFailureImportance.md) · [`CriticalitySuccessImportance`](../c-e/CriticalitySuccessImportance.md) · [`FussellVeselyImportance`](../f-k/FussellVeselyImportance.md) · [`ImprovementImportance`](../f-k/ImprovementImportance.md) · [`RiskAchievementImportance`](RiskAchievementImportance.md) · [`RiskReductionImportance`](RiskReductionImportance.md) · [`StructuralImportance`](StructuralImportance.md) · [`differential_entropy`](../c-e/differential_entropy.md)
<!-- END GENERATED -->

Sobol global sensitivity indices of a scalar function over input distributions (`scipy.stats.sobol_indices` parity).

## Details

- Returns `{ firstOrder, totalOrder, totalVariance, n }` arrays, one entry per input distribution, estimated by the Saltelli (2010) estimator over `n` (default 1024) quasirandom points.
- `func` receives one point per call; pass `{ seed }` through options to make the estimate reproducible.

## Examples

### Basic Examples

```ts
const s = sobol_indices((x) => x[0] + x[1], [normalDist(0, 1), normalDist(0, 1)]);
s.firstOrder[0]; // => 0.4912678777594965
s.totalOrder[0]; // => 0.4872513486204186
```

## See Also

[`discrepancy`](../c-e/discrepancy.md) measures the uniformity of the same point sets.
