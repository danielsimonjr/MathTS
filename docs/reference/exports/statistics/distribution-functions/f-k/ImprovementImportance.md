# ImprovementImportance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/descriptive-p2-distributions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/descriptive-p2-distributions.ts)

**Surfaces:** functions export

**Usage**

```ts
ImprovementImportance(system: CoherentSystemSpec, reliabilitiesOrDists: readonly number[] | Float64Array | readonly (Distribution | ExtendedDistribution)[], t?: number): number[]
```

**See Also:** [`CriticalityFailureImportance`](../c-e/CriticalityFailureImportance.md) · [`CriticalitySuccessImportance`](../c-e/CriticalitySuccessImportance.md) · [`FussellVeselyImportance`](FussellVeselyImportance.md) · [`RiskAchievementImportance`](../r-w/RiskAchievementImportance.md) · [`RiskReductionImportance`](../r-w/RiskReductionImportance.md) · [`StructuralImportance`](../r-w/StructuralImportance.md) · [`differential_entropy`](../c-e/differential_entropy.md) · [`directional_stats`](../c-e/directional_stats.md)
<!-- END GENERATED -->

Improvement potential importance of every component: how reliable the system gets when the component becomes perfect (`ImprovementImportance` parity).

## Details

- Compares the system reliability with the component pinned to 1.
- System, reliability, and distribution arguments follow [`CriticalityFailureImportance`](../c-e/CriticalityFailureImportance.md).

## Examples

### Basic Examples

```ts
ImprovementImportance('parallel', [0.9, 0.8]); // => [0.02, 0.02]
```

## See Also

[`FussellVeselyImportance`](FussellVeselyImportance.md).
