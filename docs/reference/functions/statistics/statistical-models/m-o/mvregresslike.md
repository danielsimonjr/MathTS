# mvregresslike

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-fitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-fitting.ts)

**Surfaces:** functions export

**Usage**

```ts
mvregresslike(XInput: NativeMatrixInput<number[][]> | readonly (readonly (readonly number[])[])[], YInput: NativeMatrixInput<number[][]>, betaInput: readonly (readonly number[])[] | readonly number[], sigmaInput: NativeMatrixInput<number[][]>): MvRegressLikeResult
```

**See Also:** [`CensoredLinearModel`](../a-c/CensoredLinearModel.md) · [`GeneralizedLinearModel`](../g-k/GeneralizedLinearModel.md) · [`LinearModel`](../l/LinearModel.md) · [`MultinomialRegression`](MultinomialRegression.md) · [`fitglm`](../f/fitglm.md) · [`fitlmcens`](../f/fitlmcens.md) · [`fitmnr`](../f/fitmnr.md) · [`fitrqlinear`](../f/fitrqlinear.md)
<!-- END GENERATED -->

Likelihood evaluation of a multivariate regression at fixed parameters.

## Details

- `mvregresslike(X, Y, beta, sigma)` matches MATLAB `mvregresslike`: given the design `X`, the responses `Y` (`n x d`), the coefficient matrix `beta` (`p x d` for a shared design, a vector for a panel design) and the error covariance `sigma` (`d x d`, positive definite), it returns `{ nlogl, covb }`: the negative log-likelihood and the Fisher (Cholesky-based) covariance of `beta`.
- A non-SPD `sigma` throws `RangeError`.

## Examples

### Basic Examples

```ts
const r = mvregresslike([[1], [2], [3]], [[2], [4], [5]], [[2]], [[1]]);
[Math.round(r.nlogl * 1e12) / 1e12, Math.round(r.covb[0][0] * 1e12) / 1e12];
// => [3.256815599614, 0.071428571429]
```

## See Also

[`mvregress`](mvregress.md) estimates the parameters instead.
