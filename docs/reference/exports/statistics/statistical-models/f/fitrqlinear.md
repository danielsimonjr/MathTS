# fitrqlinear

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-fitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-fitting.ts)

**Surfaces:** functions export

**Usage**

```ts
fitrqlinear(XInput: NativeMatrixInput<number[][]>, yInput: ScientificVector, options?: FitRqLinearOptions): RqLinearResult
```

**See Also:** [`CensoredLinearModel`](../a-c/CensoredLinearModel.md) · [`GeneralizedLinearModel`](../g-k/GeneralizedLinearModel.md) · [`LinearModel`](../l/LinearModel.md) · [`MultinomialRegression`](../m-o/MultinomialRegression.md) · [`fitglm`](fitglm.md) · [`fitlmcens`](fitlmcens.md) · [`fitmnr`](fitmnr.md) · [`mvregress`](../m-o/mvregress.md)
<!-- END GENERATED -->

Linear quantile regression.

## Details

- `fitrqlinear(X, y, options?)` fits the linear model at the quantile `options.quantile` (default `0.5`, the median regression), by the iterated interior-point least-absolute-deviation solve; `options` follows `FitRqLinearOptions`.
- The result is `RqLinearResult` with `coefficients` (slopes), `intercept`, `beta` (both together, intercept first), `quantile`, `fittedValues`, `residuals`, `loss` (the pinball loss at the quantile), `iterations` and `predict(Xnew)`.

## Examples

### Basic Examples

```ts
const r = fitrqlinear([[1], [2], [3], [4]], [2, 3.9, 6, 8.2]);
[r.coefficients[0], r.intercept]; // => [2.069808837299, -0.148543222906]
```

## See Also

[`LinearModel`](../l/LinearModel.md) fits the mean instead of a quantile.
