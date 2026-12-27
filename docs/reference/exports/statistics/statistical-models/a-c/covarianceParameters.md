# covarianceParameters

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mixed-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mixed-models.ts)

**Surfaces:** functions export

**Usage**

```ts
covarianceParameters(model: MixedModelLike): CovarianceParametersResult
```

**See Also:** [`GeneralizedLinearMixedModel`](../g-k/GeneralizedLinearMixedModel.md) · [`LinearMixedModel`](../l/LinearMixedModel.md) · [`fitglme`](../f/fitglme.md) · [`fitlme`](../f/fitlme.md) · [`fitlmematrix`](../f/fitlmematrix.md) · [`fixedEffects`](../f/fixedEffects.md) · [`randomEffects`](../p-r/randomEffects.md)
<!-- END GENERATED -->

Covariance parameters (random-effect covariance) of a mixed model.

## Details

- `covarianceParameters(model)` reads the fitted state of the mixed model (a `LinearMixedModel` or `GeneralizedLinearMixedModel` object) and returns `{ psi, residualStd, residualVariance, theta, groupNames }`: the per-group random-effect covariance matrices `psi`, the unconstrained Cholesky parameters `theta`, and the residual standard deviation and variance.

## Examples

### Basic Examples

```ts
const m = LinearMixedModel([[1], [2], [3], [4]], [2, 3.9, 6, 8.2], ['a', 'a', 'b', 'b'], {});
Math.round(covarianceParameters(m).residualStd * 1e12) / 1e12; // => 0.107238052948
```

## See Also

[`fixedEffects`](../f/fixedEffects.md) and [`randomEffects`](../p-r/randomEffects.md) read the other fitted parts.
