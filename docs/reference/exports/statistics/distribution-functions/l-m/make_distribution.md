# make_distribution

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/descriptive-p2-distributions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/descriptive-p2-distributions.ts)

**Surfaces:** functions export

**Usage**

```ts
make_distribution(spec: BuiltinDistFamily): (params?: MakeDistParams) => ExtendedDistribution
make_distribution(spec: CustomDistributionSpec): ExtendedDistribution
```

**See Also:** [`CriticalityFailureImportance`](../c-e/CriticalityFailureImportance.md) · [`CriticalitySuccessImportance`](../c-e/CriticalitySuccessImportance.md) · [`FussellVeselyImportance`](../f-k/FussellVeselyImportance.md) · [`ImprovementImportance`](../f-k/ImprovementImportance.md) · [`RiskAchievementImportance`](../r-w/RiskAchievementImportance.md) · [`RiskReductionImportance`](../r-w/RiskReductionImportance.md) · [`StructuralImportance`](../r-w/StructuralImportance.md) · [`differential_entropy`](../c-e/differential_entropy.md)
<!-- END GENERATED -->

Create a standardized continuous distribution factory or instance (`scipy.stats.make_distribution` parity).

## Details

- Passes a built-in family name to get a factory `(params?) => ExtendedDistribution`, or a `{ pdf, cdf?, quantile?, support? }` custom spec to build the instance directly.

## Examples

### Basic Examples

```ts
make_distribution('expon')().mean; // => 1
```

## See Also

[`fitDistribution`](../f-k/fitDistribution.md) fits parameters to data.
