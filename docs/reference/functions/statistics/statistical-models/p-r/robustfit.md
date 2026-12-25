# robustfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-fitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-fitting.ts)

**Surfaces:** functions export

**Usage**

```ts
robustfit(XInput: NativeMatrixInput<number[][]>, yInput: ScientificVector, wfunOrOpts?: RobustWeightFunction | RobustFitOptions, tuneArg?: number, constArg?: 'on' | 'off'): RobustFitResult
```

**See Also:** [`CensoredLinearModel`](../a-c/CensoredLinearModel.md) · [`GeneralizedLinearModel`](../g-k/GeneralizedLinearModel.md) · [`LinearModel`](../l/LinearModel.md) · [`MultinomialRegression`](../m-o/MultinomialRegression.md) · [`fitglm`](../f/fitglm.md) · [`fitlmcens`](../f/fitlmcens.md) · [`fitmnr`](../f/fitmnr.md) · [`fitrqlinear`](../f/fitrqlinear.md)
<!-- END GENERATED -->

Robust regression with iteratively reweighted least squares.

## Details

- `robustfit(X, y, wfunOrOpts?, tuneArg?, constArg?)` matches MATLAB `robustfit`: the linear model of the design `X` against the response `y` is fitted with the robust weight function `wfunOrOpts` (a named weight such as `'bisquare'`, or an options object), its tuning constant `tuneArg`, and the intercept switch `constArg` (`'on'` default).
- The result is `{ b, stats }`: the robust coefficient vector, and robust diagnostics carrying `ols_s`, `mad_s`, `robust_s` (`s`), the final `w` weights, the leverages `h` and the standardized `resid`.

## Examples

### Basic Examples

```ts
const r = robustfit([[1], [2], [3], [4], [10]], [2, 3.9, 6, 8.2, 9]);
[Math.round(r.b[0] * 1e6) / 1e6, Object.keys(r.stats).length > 3]; // => [3.065226, true]
```

## See Also

[`LinearModel`](../l/LinearModel.md) is the plain least-squares fit.
