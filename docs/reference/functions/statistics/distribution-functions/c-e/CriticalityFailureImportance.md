# CriticalityFailureImportance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/descriptive-p2-distributions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/descriptive-p2-distributions.ts)

**Surfaces:** functions export

**Usage**

```ts
CriticalityFailureImportance(system: CoherentSystemSpec, reliabilitiesOrDists: readonly number[] | Float64Array | readonly (Distribution | ExtendedDistribution)[], t?: number): number[]
```

**See Also:** [`CriticalitySuccessImportance`](CriticalitySuccessImportance.md) · [`FussellVeselyImportance`](../f-k/FussellVeselyImportance.md) · [`ImprovementImportance`](../f-k/ImprovementImportance.md) · [`RiskAchievementImportance`](../r-w/RiskAchievementImportance.md) · [`RiskReductionImportance`](../r-w/RiskReductionImportance.md) · [`StructuralImportance`](../r-w/StructuralImportance.md) · [`differential_entropy`](differential_entropy.md) · [`directional_stats`](directional_stats.md)
<!-- END GENERATED -->

Criticality failure importance of every component, the conditional probability that a component caused system failure (`CriticalityFailureImportance` parity).

## Details

- `Iᵢ = Birnbaumᵢ·Fᵢ/F_S` over the exact reliability polynomial of the system.
- The system is `'series'`, `'parallel'`, a `{ kind: 'kOfN', k, n }` spec, or a Boolean structure supporting up to 20 components.
- Components pass reliabilities in `[0, 1]`, or lifetime distributions with the evaluation time `t`.

## Examples

### Basic Examples

```ts
CriticalityFailureImportance('series', [0.9, 0.8]); // => [0.28571428571428575, 0.6428571428571429]
```

## See Also

[`CriticalitySuccessImportance`](CriticalitySuccessImportance.md) is the success-side dual.
