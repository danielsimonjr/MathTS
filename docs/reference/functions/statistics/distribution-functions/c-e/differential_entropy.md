# differential_entropy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/descriptive-p2-distributions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/descriptive-p2-distributions.ts)

**Surfaces:** functions export

**Usage**

```ts
differential_entropy(values: DistNumericSeq, opts?: DifferentialEntropyOptions): number
```

**See Also:** [`CriticalityFailureImportance`](CriticalityFailureImportance.md) · [`CriticalitySuccessImportance`](CriticalitySuccessImportance.md) · [`FussellVeselyImportance`](../f-k/FussellVeselyImportance.md) · [`ImprovementImportance`](../f-k/ImprovementImportance.md) · [`RiskAchievementImportance`](../r-w/RiskAchievementImportance.md) · [`RiskReductionImportance`](../r-w/RiskReductionImportance.md) · [`StructuralImportance`](../r-w/StructuralImportance.md) · [`directional_stats`](directional_stats.md)
<!-- END GENERATED -->

Sample differential entropy of a continuous distribution (`scipy.stats.differential_entropy` parity).

## Details

- All four SciPy estimators: `'vasicek'`, `'van es'`, `'ebrahimi'`, `'correa'`, with `'auto'` selecting by size (`n <= 10` van es, `n <= 1000` ebrahimi, else vasicek).
- `{ window_length }` m must satisfy `1 <= m < n/2` (default `floor(√n + 1/2)`); `{ base }` changes the logarithm base.
- Needs at least 2 non-NaN observations.

## Examples

### Basic Examples

```ts
differential_entropy([1, 2, 3, 4, 5, 6, 7, 8]); // => 2.3164694315252525
```

## See Also

[`entr`](entr.md) is the per-observation entropy term.
