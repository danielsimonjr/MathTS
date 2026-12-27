# statsExp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/descriptive-p2-distributions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/descriptive-p2-distributions.ts)

**Surfaces:** functions export

**Usage**

```ts
statsExp(dist: Distribution | ExtendedDistribution): ExtendedDistribution
```

**See Also:** [`CriticalityFailureImportance`](../c-e/CriticalityFailureImportance.md) · [`CriticalitySuccessImportance`](../c-e/CriticalitySuccessImportance.md) · [`FussellVeselyImportance`](../f-k/FussellVeselyImportance.md) · [`ImprovementImportance`](../f-k/ImprovementImportance.md) · [`RiskAchievementImportance`](RiskAchievementImportance.md) · [`RiskReductionImportance`](RiskReductionImportance.md) · [`StructuralImportance`](StructuralImportance.md) · [`differential_entropy`](../c-e/differential_entropy.md)
<!-- END GENERATED -->

Exponential transform `Y = exp(X)` of a continuous random variable (`scipy.stats.exp` parity).

## Details

- `pdf(y) = pdf(ln y)/y` for `y > 0`, `cdf(0) = 0`, and `quantile(p) = exp(quantile(p))`.
- The moments integrate `exp(x)·pdf(x)` over the source's real line.

## Examples

### Basic Examples

```ts
statsExp(exponentialDist(1)).quantile(0.5); // => 2
```

## See Also

[`rvExp`](rvExp.md) is the alias and [`statsLog`](statsLog.md) the inverse transform.
