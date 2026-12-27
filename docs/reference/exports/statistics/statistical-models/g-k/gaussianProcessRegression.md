# gaussianProcessRegression

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/gaussian-process.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/gaussian-process.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gaussianProcessRegression(XInput: NativeMatrixInput<readonly (readonly number[])[]>, targets: readonly number[] | VectorMatrix, options?: GPOptions): GPModel
```

**See Also:** [`fitrgp`](../f/fitrgp.md) · [`gpRegression`](gpRegression.md)
<!-- END GENERATED -->

Gaussian process regression fit (Wolfram-style name of `fitrgp`).

## Details

- `gaussianProcessRegression(X, targets, options?)` is the same fit as [`fitrgp`](../f/fitrgp.md) under the Wolfram-facing name: the model object exposes the fitted hyperparameters, the log marginal likelihood, and `predict(Xnew)` returning `{ mean, variance, std }`.
- `options` follows `GPOptions`; the observation matrix `X` holds one point per row.

## Examples

### Basic Examples

```ts
const g = gaussianProcessRegression([[0], [1], [2], [3]], [0, 1, 0, 1]);
g.predict([[1.5]]).mean[0]; // => 0.4826030256112993
```

## See Also

[`fitrgp`](../f/fitrgp.md) documents the model object in full.
