# RiskReductionImportance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/descriptive-p2-distributions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/descriptive-p2-distributions.ts)

**Surfaces:** functions export

**Usage**

```ts
RiskReductionImportance(system: CoherentSystemSpec, reliabilitiesOrDists: readonly number[] | Float64Array | readonly (Distribution | ExtendedDistribution)[], tOrOpts?: number | RiskImportanceOptions, optsArg?: RiskImportanceOptions): number[]
```

**See Also:** [`CriticalityFailureImportance`](../c-e/CriticalityFailureImportance.md) · [`CriticalitySuccessImportance`](../c-e/CriticalitySuccessImportance.md) · [`FussellVeselyImportance`](../f-k/FussellVeselyImportance.md) · [`ImprovementImportance`](../f-k/ImprovementImportance.md) · [`RiskAchievementImportance`](RiskAchievementImportance.md) · [`StructuralImportance`](StructuralImportance.md) · [`differential_entropy`](../c-e/differential_entropy.md) · [`directional_stats`](../c-e/directional_stats.md)
<!-- END GENERATED -->

Risk reduction importance of every component (`RiskReductionImportance` parity).

## Details

- Measures the system failure mass removed by perfecting the component; a parallel system with low component failure can drive the value to `Infinity`.
- System, reliability, and distribution arguments follow [`CriticalityFailureImportance`](../c-e/CriticalityFailureImportance.md).

## Examples

### Basic Examples

```ts
RiskReductionImportance('series', [0.9, 0.8]); // => [1.4, 2.8]
```

## See Also

[`RiskAchievementImportance`](RiskAchievementImportance.md).
