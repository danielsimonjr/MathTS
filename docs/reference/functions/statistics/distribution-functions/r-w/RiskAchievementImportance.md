# RiskAchievementImportance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/descriptive-p2-distributions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/descriptive-p2-distributions.ts)

**Surfaces:** functions export

**Usage**

```ts
RiskAchievementImportance(system: CoherentSystemSpec, reliabilitiesOrDists: readonly number[] | Float64Array | readonly (Distribution | ExtendedDistribution)[], tOrOpts?: number | RiskImportanceOptions, optsArg?: RiskImportanceOptions): number[]
```

**See Also:** [`CriticalityFailureImportance`](../c-e/CriticalityFailureImportance.md) · [`CriticalitySuccessImportance`](../c-e/CriticalitySuccessImportance.md) · [`FussellVeselyImportance`](../f-k/FussellVeselyImportance.md) · [`ImprovementImportance`](../f-k/ImprovementImportance.md) · [`RiskReductionImportance`](RiskReductionImportance.md) · [`StructuralImportance`](StructuralImportance.md) · [`differential_entropy`](../c-e/differential_entropy.md) · [`directional_stats`](../c-e/directional_stats.md)
<!-- END GENERATED -->

Risk achievement (Birnbaum) importance of every component (Wolfram `RiskAchievementImportance` parity).

## Details

- The Birnbaum importance `R_S(1ᵢ) − R_S(0ᵢ)`; `{ form: 'difference' }` reports `F_S(0ᵢ) − F_S(R)` instead.
- System, reliability, and distribution arguments follow [`CriticalityFailureImportance`](../c-e/CriticalityFailureImportance.md).

## Examples

### Basic Examples

```ts
RiskAchievementImportance('parallel', [0.9, 0.8]); // => [10, 5]
```

## See Also

[`RiskReductionImportance`](RiskReductionImportance.md).
