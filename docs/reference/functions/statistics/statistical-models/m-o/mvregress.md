# mvregress

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-fitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-fitting.ts)

**Surfaces:** functions export

**Usage**

```ts
mvregress(XInput: NativeMatrixInput<number[][]> | readonly (readonly (readonly number[])[])[], YInput: NativeMatrixInput<number[][]>, options?: MvRegressOptions): MvRegressResult
```

**See Also:** [`CensoredLinearModel`](../a-c/CensoredLinearModel.md) · [`GeneralizedLinearModel`](../g-k/GeneralizedLinearModel.md) · [`LinearModel`](../l/LinearModel.md) · [`MultinomialRegression`](MultinomialRegression.md) · [`fitglm`](../f/fitglm.md) · [`fitlmcens`](../f/fitlmcens.md) · [`fitmnr`](../f/fitmnr.md) · [`fitrqlinear`](../f/fitrqlinear.md)
<!-- END GENERATED -->

Multivariate linear regression with estimated error covariance.

## Details

- `mvregress(X, Y, options?)` matches MATLAB `mvregress`: it fits one coefficient matrix `beta` for the shared design `X` (`n x p`, or a panel array of per-row matrices) against the multivariate response matrix `Y` (`n x d`) by maximum likelihood, estimating `sigma` (the `d x d` error covariance) at the same time.
- The result is `{ beta, sigma, residuals, covb, logLikelihood, iterations }`.
- `options` follows `MvRegressOptions` (algorithm, tolerance, iterations, start values).

## Examples

### Basic Examples

```ts
const r = mvregress([[1], [2], [3]], [[2], [4], [5]]);
[r.beta[0][0] < 1.79, r.iterations > 0]; // => [true, true]
```

## See Also

[`mvregresslike`](mvregresslike.md) evaluates the likelihood at given parameters.
