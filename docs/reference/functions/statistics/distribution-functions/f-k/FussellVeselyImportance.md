# FussellVeselyImportance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/descriptive-p2-distributions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/descriptive-p2-distributions.ts)

**Surfaces:** functions export

**Usage**

```ts
FussellVeselyImportance(system: CoherentSystemSpec, reliabilitiesOrDists: readonly number[] | Float64Array | readonly (Distribution | ExtendedDistribution)[], t?: number): number[]
```

**See Also:** [`CriticalityFailureImportance`](../c-e/CriticalityFailureImportance.md) · [`CriticalitySuccessImportance`](../c-e/CriticalitySuccessImportance.md) · [`ImprovementImportance`](ImprovementImportance.md) · [`RiskAchievementImportance`](../r-w/RiskAchievementImportance.md) · [`RiskReductionImportance`](../r-w/RiskReductionImportance.md) · [`StructuralImportance`](../r-w/StructuralImportance.md) · [`differential_entropy`](../c-e/differential_entropy.md) · [`directional_stats`](../c-e/directional_stats.md)
<!-- END GENERATED -->

Fussell-Vesely importance of every component over the minimal cut sets of a system (`FussellVeselyImportance` parity).

## Details

- Sums the component's contribution over the minimal cut sets and divides by the system failure probability `F_S`.
- System, reliability, and distribution arguments follow [`CriticalityFailureImportance`](../c-e/CriticalityFailureImportance.md).

## Examples

### Basic Examples

```ts
FussellVeselyImportance('parallel', [0.9, 0.8]); // => [1, 1]
```

## See Also

[`ImprovementImportance`](ImprovementImportance.md).
