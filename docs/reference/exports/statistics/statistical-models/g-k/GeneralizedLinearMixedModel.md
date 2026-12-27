# GeneralizedLinearMixedModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mixed-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mixed-models.ts)

**Surfaces:** functions export

**Usage**

```ts
GeneralizedLinearMixedModel(data: MixedModelTabularData, formula: string, options?: FitGlmeOptions): GeneralizedLinearMixedModelObject
GeneralizedLinearMixedModel(X: NativeMatrixInput<number[][]>, y: ScientificVector, group: readonly (string | number)[], options?: FitGlmeOptions): GeneralizedLinearMixedModelObject
```

**See Also:** [`LinearMixedModel`](../l/LinearMixedModel.md) · [`covarianceParameters`](../a-c/covarianceParameters.md) · [`fitglme`](../f/fitglme.md) · [`fitlme`](../f/fitlme.md) · [`fitlmematrix`](../f/fitlmematrix.md) · [`fixedEffects`](../f/fixedEffects.md) · [`randomEffects`](../p-r/randomEffects.md)
<!-- END GENERATED -->

Generalized linear mixed-effects model object.

## Details

- `GeneralizedLinearMixedModel(data, formula, options?)` fits the GLMM of a tabular dataset against the `formula` string; `GeneralizedLinearMixedModel(X, y, group, options?)` is the matrix form with the grouping categories `group`.
- The model object exposes `coefficients`, `stderr`, `tValues`, `pValues`, `covb`, the random-effect fields (`randomEffectValues`, `randomEffectStderr`, `randomEffectGroups`, `randomEffectNames`, `psi`, `theta`), `residualStd`, `residualVariance`, `logLikelihood`, `aic`, `bic`, `deviance`, `dfResidual`, `fittedValues`, `residuals` and the methods `fixedEffects()`, `randomEffects()`, `covarianceParameters()`, `coefCI`, `coefTest` and `predict`.
- `options` follows `FitGlmeOptions` (link, family, iteration and tolerance knobs).

## Examples

### Basic Examples

```ts
const m = GeneralizedLinearMixedModel([[1], [2], [3], [4]], [0, 0, 1, 1], ['a', 'a', 'b', 'b'], {});
m.kind; // => 'GeneralizedLinearMixedModel'
```

## See Also

[`fitglme`](../f/fitglme.md) is the MATLAB-named twin, and [`LinearMixedModel`](../l/LinearMixedModel.md) the Gaussian case.
