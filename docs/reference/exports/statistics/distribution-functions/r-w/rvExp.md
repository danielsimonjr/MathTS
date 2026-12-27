# rvExp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/descriptive-p2-distributions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/descriptive-p2-distributions.ts)

**Surfaces:** functions export

**Usage**

```ts
rvExp(dist: Distribution | ExtendedDistribution): ExtendedDistribution
```

**See Also:** [`CriticalityFailureImportance`](../c-e/CriticalityFailureImportance.md) · [`CriticalitySuccessImportance`](../c-e/CriticalitySuccessImportance.md) · [`FussellVeselyImportance`](../f-k/FussellVeselyImportance.md) · [`ImprovementImportance`](../f-k/ImprovementImportance.md) · [`RiskAchievementImportance`](RiskAchievementImportance.md) · [`RiskReductionImportance`](RiskReductionImportance.md) · [`StructuralImportance`](StructuralImportance.md) · [`differential_entropy`](../c-e/differential_entropy.md)
<!-- END GENERATED -->

Alias of [`statsExp`](statsExp.md): the distribution of `Y = exp(X)` (`scipy.stats.exp` parity).

## Details

- `Y = exp(X)` shifts the law onto the positive half-line; the density divides by `y` by the change-of-variables rule.

## Examples

### Basic Examples

```ts
rvExp(exponentialDist(1)).quantile(0.5); // => 2
```

## See Also

[`statsExp`](statsExp.md) is the primary name.
