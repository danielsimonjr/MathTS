# CriticalitySuccessImportance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/descriptive-p2-distributions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/descriptive-p2-distributions.ts)

**Surfaces:** functions export

**Usage**

```ts
CriticalitySuccessImportance(system: CoherentSystemSpec, reliabilitiesOrDists: readonly number[] | Float64Array | readonly (Distribution | ExtendedDistribution)[], t?: number): number[]
```

**See Also:** [`CriticalityFailureImportance`](CriticalityFailureImportance.md) · [`FussellVeselyImportance`](../f-k/FussellVeselyImportance.md) · [`ImprovementImportance`](../f-k/ImprovementImportance.md) · [`RiskAchievementImportance`](../r-w/RiskAchievementImportance.md) · [`RiskReductionImportance`](../r-w/RiskReductionImportance.md) · [`StructuralImportance`](../r-w/StructuralImportance.md) · [`differential_entropy`](differential_entropy.md) · [`directional_stats`](directional_stats.md)
<!-- END GENERATED -->

Criticality success importance of every component: `Iᵢ = Birnbaumᵢ·Rᵢ/R_S` (`CriticalitySuccessImportance` parity).

## Details

- Shares the system specification and reliability arguments of [`CriticalityFailureImportance`](CriticalityFailureImportance.md).

## Examples

### Basic Examples

```ts
CriticalitySuccessImportance('parallel', [0.9, 0.8]); // => [0.18367346938775508, 0.08163265306122448]
```

## See Also

[`CriticalityFailureImportance`](CriticalityFailureImportance.md).
