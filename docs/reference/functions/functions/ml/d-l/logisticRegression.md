# logisticRegression

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/ml/logistic-regression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/ml/logistic-regression.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
logisticRegression(XInput: NativeMatrixInput<number[][]>, response: ScientificVector, opts?: LogisticRegressionOptions): LogisticRegressionResult
```

<!-- END GENERATED -->

Binary logistic regression fit by iteratively reweighted least squares (IRLS).

## Details

- The model is `P(y = 1 | x) = sigmoid(xᵀβ)`, fit by Newton–Raphson on the Bernoulli log-likelihood: every step solves `(XᵀWX) Δ = Xᵀ(y − p)` for the update, with the weights `W = diag(p(1 − p))` at the current probabilities.
- `opts.intercept` (default `true`) prepends a column of ones; `opts.tol` (default `1e-8`) is the convergence tolerance on the max-norm of the Newton step; `opts.maxIter` (default `100`) caps the iterations.
- The design matrix is empty, the lengths of `X` and `y` differ, or a response value is not `0` or `1` — each throws. A step that would overshoot is damped to a max-norm of 25, which keeps the iteration stable on perfectly separable data where the unbounded MLE diverges; a tiny `1e-8` ridge term keeps `XᵀWX` solvable when predictors are collinear.
- The result is `{ coefficients, intercept, predictProba, predict }`: `coefficients` are for the original predictors, `intercept` is `0` when the option turned it off, `predictProba(x)` returns `P(y = 1 | x)` per new row, and `predict(x)` applies the `0.5` threshold.

## Examples

### Basic Examples

```ts
const m = logisticRegression([[-2], [-1], [1], [2]], [0, 0, 1, 1]);
m.predict([[3]]); // => [1]
m.predict([[-3]]); // => [0]
m.predictProba([[0]]); // => [0.49999999711862814]
```

With `intercept: false`, the intercept is `0` and every predictor carries its own weight:

```ts
const m2 = logisticRegression([[-2], [-1], [1], [2]], [0, 0, 1, 1], { intercept: false });
m2.intercept; // => 0
```

## See Also

[`gaussianKDE`](gaussianKDE.md) estimates a density without labels, and [`knnClassify`](knnClassify.md) classifies by neighbor vote.
