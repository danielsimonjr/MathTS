# CensoredLinearModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-fitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-fitting.ts)

**Surfaces:** functions export

**Usage**

```ts
CensoredLinearModel(XInput: NativeMatrixInput<number[][]>, yInput: ScientificVector, censoredInput?: readonly CensorFlag[], options?: FitLmCensOptions): CensoredLinearModelObject
```

**See Also:** [`GeneralizedLinearModel`](../g-k/GeneralizedLinearModel.md) · [`LinearModel`](../l/LinearModel.md) · [`MultinomialRegression`](../m-o/MultinomialRegression.md) · [`fitglm`](../f/fitglm.md) · [`fitlmcens`](../f/fitlmcens.md) · [`fitmnr`](../f/fitmnr.md) · [`fitrqlinear`](../f/fitrqlinear.md) · [`mvregress`](../m-o/mvregress.md)
<!-- END GENERATED -->

MATLAB-style linear model fitted to censored observations.

## Details

- `CensoredLinearModel(X, y, censoredInput?, options?)` fits the linear model of the design `X` (rows are observations) against the response `y`, where the censor flags `censoredInput` mark each observation as uncensored (`0`/`false`), left-censored, or otherwise interval-censored (Tobit likelihood).
- The returned `CensoredLinearModelObject` exposes `coefficients`, `sigma`, `stderr`, `tValues`, `pValues`, `covb`, `logLikelihood`, `aic`, `bic`, `dfResidual`, `fittedValues`, `residuals`, `numCensored`, `intercept`, `predict(Xnew)` and `coefCI`.
- [`fitlmcens`](../f/fitlmcens.md) is the same fit under the MATLAB `fitlmcens` name.

## Examples

### Basic Examples

```ts
const m = CensoredLinearModel([[1], [2], [3], [4]], [2, 3.9, 6, 8.2], [0, 0, 0, 0]);
Math.round(m.coefficients[1] * 1e12) / 1e12; // => 2.07
CensoredLinearModel([[1], [2], [3], [4]], [2, 3, 6, 8], [0, 1, 0, 0]).numCensored; // => 1
```

## See Also

[`LinearModel`](../l/LinearModel.md) is the uncensored variant.
