# nlinfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/nonlinear-regression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/nonlinear-regression.ts)

**Surfaces:** functions export

**Usage**

```ts
nlinfit(x: SplineVectorInput, y: SplineVectorInput, model: RegressionModel<number>, beta0: SplineVectorInput, options?: NlinfitOptions): NlinfitResult
nlinfit(x: readonly (readonly number[])[], y: SplineVectorInput, model: RegressionModel<number[]>, beta0: SplineVectorInput, options?: NlinfitOptions): NlinfitResult
nlinfit(x: PredictorInput, y: SplineVectorInput, model: AnyRegressionModel, beta0: SplineVectorInput, options: NlinfitOptions = {}): NlinfitResult
```

**See Also:** [`fitnlm`](../f-1/fitnlm.md) · [`nlparci`](nlparci.md) · [`nlpredci`](nlpredci.md) · [`profileLikelihood`](../p/profileLikelihood.md)
<!-- END GENERATED -->

Nonlinear regression with inference outputs (MATLAB `nlinfit`).

## Details

- `nlinfit(x, y, model, beta0, options?)` fits the model — a function `(b, x) => y` or a formula — by robust Gauss-Newton from `beta0`, and returns the full regression packet `{ beta, R, J, CovB, MSE, dfe, converged }`: estimates, the R diag of residuals, the Jacobian, the coefficient covariance and the error statistics.
- Iteration and robust-loss settings ride on the options; the Jacobian and covariance feed [`nlparci`](nlparci.md) and [`nlpredci`](nlpredci.md) directly.

## Examples

### Basic Examples

The line through `y = x^2` samples:

```ts
nlinfit([0, 1, 2, 3], [0, 1, 4, 9], (b, x) => b[0] * x + b[1], [1, 0]).beta; // => [2.999999999998694, -0.9999999999972201]
```

### Properties and Relations

The covariance matches the parameter covariance of the same fit:

```ts
nlinfit([0, 1, 2, 3], [0, 1, 4, 9], (b, x) => b[0] * x + b[1], [1, 0]).dfe; // => 2
```

## See Also

[`fitnlm`](../f-1/fitnlm.md) wraps the same fit for reporting, and [`nlparci`](nlparci.md)/[`nlpredci`](nlpredci.md) consume its outputs.
