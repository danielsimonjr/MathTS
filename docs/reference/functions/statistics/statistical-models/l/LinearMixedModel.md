# LinearMixedModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mixed-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mixed-models.ts)

**Surfaces:** functions export

**Usage**

```ts
LinearMixedModel(data: MixedModelTabularData, formula: string, options?: FitLmeOptions): LinearMixedModelObject
LinearMixedModel(X: NativeMatrixInput<number[][]>, y: ScientificVector, group: readonly (string | number)[], options?: FitLmeOptions): LinearMixedModelObject
```

**See Also:** [`GeneralizedLinearMixedModel`](../g-k/GeneralizedLinearMixedModel.md) · [`covarianceParameters`](../a-c/covarianceParameters.md) · [`fitglme`](../f/fitglme.md) · [`fitlme`](../f/fitlme.md) · [`fitlmematrix`](../f/fitlmematrix.md) · [`fixedEffects`](../f/fixedEffects.md) · [`randomEffects`](../p-r/randomEffects.md)
<!-- END GENERATED -->

Linear mixed-effects model object.

## Details

- `LinearMixedModel(data, formula, options?)` fits the LMM of a tabular dataset against the `formula` string; `LinearMixedModel(X, y, group, options?)` is the matrix form with one grouping category per row.
- The model object exposes `coefficients`, `stderr`, `tValues`, `pValues`, `covb`, the random-effect fields (`randomEffectValues`, `randomEffectStderr`, `randomEffectGroups`, `randomEffectNames`, `psi`, `theta`), `residualStd`, `residualVariance`, `logLikelihood`, `aic`, `bic`, `deviance`, `dfResidual`, `fittedValues`, `marginalFitted`, `residuals`, `fitMethod`, plus the methods `fixedEffects()`, `randomEffects()`, `covarianceParameters()`, `coefCI`, `coefTest` and `predict`.
- `options` follows `FitLmeOptions` (REML or maximum likelihood, iteration and tolerance knobs).

## Examples

### Basic Examples

```ts
const m = LinearMixedModel([[1], [2], [3], [4]], [2, 3.9, 6, 8.2], ['a', 'a', 'b', 'b'], {});
m.kind; // => 'LinearMixedModel'
```

## See Also

[`fitlme`](../f/fitlme.md) is the MATLAB-named twin, and [`GeneralizedLinearMixedModel`](../g-k/GeneralizedLinearMixedModel.md) the non-Gaussian case.
