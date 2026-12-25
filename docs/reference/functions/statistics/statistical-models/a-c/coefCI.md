# coefCI

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-inference.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-inference.ts)

**Surfaces:** functions export

**Usage**

```ts
coefCI(model: CoefCIModelInput, alpha?: number): [number, number][]
```

**See Also:** [`coefTest`](coefTest.md) · [`designMatrix`](../d-e/designMatrix-2.md) · [`devianceTest`](../d-e/devianceTest.md) · [`glmval`](../g-k/glmval.md) · [`invpred`](../g-k/invpred.md) · [`polyconf`](../p-r/polyconf.md) · [`regress`](../p-r/regress.md) · [`regstats`](../p-r/regstats.md)
<!-- END GENERATED -->

Coefficient confidence intervals of a regression model.

## Details

- `coefCI(model, alpha?)` returns one `[low, high]` pair per model coefficient: the two-sided t (or normal) interval at `model`'s degrees of freedom, at `alpha` (default `0.05`, a 95% interval).
- The model input is a fitted model object ([`LinearModel`](../l/LinearModel.md), [`GeneralizedLinearModel`](../g-k/GeneralizedLinearModel.md) family) or any object carrying `coefficients` (or `b`), covariance `covb` and residual degrees of freedom.

## Examples

### Basic Examples

```ts
const m = LinearModel([[1], [2], [3], [4]], [2, 3.9, 6, 8.2]);
coefCI(m)[1][1] > 2.2; // => true
```

## See Also

[`coefTest`](coefTest.md) tests a hypothesis on the same estimates.
