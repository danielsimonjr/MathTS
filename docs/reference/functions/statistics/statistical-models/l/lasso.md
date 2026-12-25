# lasso

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regularized-regression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regularized-regression.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lasso(XInput: NativeMatrixInput<number[][]>, response: ScientificVector, alpha: number, opts?: CoordinateDescentOptions): RegularizedRegressionResult
lasso(XInput: NativeMatrixInput<number[][]>, response: ScientificVector, lambdaOrOpts?: readonly number[] | LassoPathOptions, opts?: LassoPathOptions): LassoPathResult
```

**See Also:** [`elasticNet`](../d-e/elasticNet.md) · [`lassoglm`](lassoglm.md) · [`ridge`](../p-r/ridge.md)
<!-- END GENERATED -->

L1-penalized regression, alone or along a cross-validated path.

## Details

- `lasso(X, y, alpha, opts?)` fits the cyclic coordinate-descent lasso at the single penalty `alpha >= 0` and returns `{ coefficients, intercept }` (the intercept is never penalized; `opts` follows `CoordinateDescentOptions` with `standardize` and the iteration knob).
- `lasso(X, y, lambdaArray | pathOpts?)` instead runs the regularization path with K-fold cross-validation (MATLAB `[B, FitInfo] = lasso`) and returns `{ B, fitInfo }`: the `p x numLambda` coefficient matrix and the `fitInfo` metadata (`intercept` per column, `lambda`, `alpha`, `df`, `mse`, `indexMinMSE`, `lambdaMinMSE`).

## Examples

### Basic Examples

```ts
const r = lasso([[1], [2], [3], [4]], [2, 3.9, 6, 8.2], 0.1);
[Math.round(r.coefficients[0] * 1e12) / 1e12, Math.round(r.intercept * 1e12) / 1e12];
// => [2.047639320225, -0.0940983005625]
```

## See Also

[`ridge`](../p-r/ridge.md) and [`elasticNet`](../d-e/elasticNet.md) are the L2 and mixed penalties.
