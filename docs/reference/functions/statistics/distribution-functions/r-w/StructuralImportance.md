# StructuralImportance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/descriptive-p2-distributions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/descriptive-p2-distributions.ts)

**Surfaces:** functions export

**Usage**

```ts
StructuralImportance(system: CoherentSystemSpec, n?: number): number[]
```

**See Also:** [`CriticalityFailureImportance`](../c-e/CriticalityFailureImportance.md) · [`CriticalitySuccessImportance`](../c-e/CriticalitySuccessImportance.md) · [`FussellVeselyImportance`](../f-k/FussellVeselyImportance.md) · [`ImprovementImportance`](../f-k/ImprovementImportance.md) · [`RiskAchievementImportance`](RiskAchievementImportance.md) · [`RiskReductionImportance`](RiskReductionImportance.md) · [`differential_entropy`](../c-e/differential_entropy.md) · [`directional_stats`](../c-e/directional_stats.md)
<!-- END GENERATED -->

Structural importance of every component: share of the 2ⁿ system states in which the component's state changes the system state (`StructuralImportance` parity).

## Details

- Depends only on the structure: `'series'`/`'parallel'` with the component count, or a `(kOfN, k, n)` or Boolean-structure specification.

## Examples

### Basic Examples

```ts
StructuralImportance('parallel', 2); // => [0.5, 0.5]
StructuralImportance({ kind: 'kOfN', k: 2, n: 3 }); // => [0.5, 0.5, 0.5]
```

## See Also

[`CriticalitySuccessImportance`](../c-e/CriticalitySuccessImportance.md) weights structure by the reliabilities.
