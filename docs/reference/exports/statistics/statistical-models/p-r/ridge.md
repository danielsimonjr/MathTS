# ridge

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regularized-regression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regularized-regression.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ridge(XInput: NativeMatrixInput<number[][]>, response: ScientificVector, alpha: number, opts?: RidgeOptions): RegularizedRegressionResult
```

**See Also:** [`elasticNet`](../d-e/elasticNet.md) · [`lasso`](../l/lasso.md) · [`lassoglm`](../l/lassoglm.md)
<!-- END GENERATED -->

L2-penalized least squares (ridge regression).

## Details

- `ridge(X, y, alpha, opts?)` solves `beta = (X'X + alpha * I)^-1 X'y` in the closed form on centered data, with `alpha >= 0` (`0` reproduces OLS); the intercept is never penalized.
- By default the predictors are centered but not standardized; `opts.standardize` gives MATLAB's standardized ridge convention (and `opts.scaled` keeps the coefficients on the standardized scale).
- The result is `{ coefficients, intercept }`.

## Examples

### Basic Examples

```ts
const r = ridge([[1], [2], [3], [4]], [2, 3.9, 6, 8.2], 1);
Math.round(r.coefficients[0] * 1e12) / 1e12; // => 1.725
```

## See Also

[`lasso`](../l/lasso.md) and [`elasticNet`](../d-e/elasticNet.md) are the L1 and mixed penalties.
