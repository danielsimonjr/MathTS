# nlpredci

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/nonlinear-regression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/nonlinear-regression.ts)

**Surfaces:** functions export

**Usage**

```ts
nlpredci(model: AnyRegressionModel, x: PredictorInput, beta: SplineVectorInput, resid: SplineVectorInput, options: NlpredciOptions): NlpredciResult
```

**See Also:** [`fitnlm`](../f-1/fitnlm.md) · [`nlinfit`](nlinfit.md) · [`nlparci`](nlparci.md) · [`profileLikelihood`](../p/profileLikelihood.md)
<!-- END GENERATED -->

Prediction intervals of a nonlinear regression (MATLAB `nlpredci`).

## Details

- `nlpredci(model, x, beta, resid, options)` predicts at each new predictor and returns `{ ypred, delta }`, where the interval of point `i` is `ypred[i] ± delta[i]`.
- `options.predOpt` picks `'observation'` (default) or `'functional'`, `options.simOpt` the simultaneous flag, and the covariance or Jacobian plus `alpha` and `mse` complete the inference inputs; `NaN` residuals drop from the degrees of freedom.

## Examples

### Basic Examples

Predict at `x = 1.5` from the line fit:

```ts
const r = nlinfit([0, 1, 2, 3], [0, 1, 4, 9], (b, x) => b[0] * x + b[1], [1, 0]);
nlpredci((b, x) => b[0] * x + b[1], [1.5], r.beta, r.R, { covar: r.CovB, predOpt: 'observation' });
// => { ypred: [3.5000000000008207], delta: [6.803091303375511] }
```

## See Also

[`nlparci`](nlparci.md) bounds the coefficients, and [`nlinfit`](nlinfit.md) produces the inputs.
