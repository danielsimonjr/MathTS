# lassoglm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regularized-regression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regularized-regression.ts)

**Surfaces:** functions export

**Usage**

```ts
lassoglm(XInput: NativeMatrixInput<number[][]>, response: ScientificVector, distr?: GlmFamily, opts?: LassoGlmOptions): LassoGlmResult
```

**See Also:** [`elasticNet`](../d-e/elasticNet.md) · [`lasso`](lasso.md) · [`ridge`](../p-r/ridge.md)
<!-- END GENERATED -->

Regularization path of a generalized linear model.

## Details

- `lassoglm(X, y, distr?, opts?)` runs the iteratively-reweighted coordinate descent across a default `lambda` path for `'normal'`, `'binomial'`, `'poisson'` or `'gamma'` (default `'normal'`), with K-fold cross-validation when `opts.cv` is given.
- The result is `{ B, fitInfo }`: the `p x numLambda` coefficient matrix and the `fitInfo` metadata (per-column `intercept`, `lambda`, `df`, `deviance`, and the MSE/CV minimizers); `opts.link`, `weights` and `offset` follow `LassoGlmOptions`.

## Examples

### Basic Examples

```ts
const r = lassoglm([[1], [2], [3], [4]], [0, 0, 1, 1], 'binomial');
[r.B.length, r.fitInfo.lambda.length > 1]; // => [1, true]
```

## See Also

[`lasso`](lasso.md) is the Gaussian case, and [`glmfit`](../g-k/glmfit.md) the unpenalized fit.
