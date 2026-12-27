# fitrgp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/gaussian-process.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/gaussian-process.ts)

**Surfaces:** functions export

**Usage**

```ts
fitrgp(XInput: NativeMatrixInput<readonly (readonly number[])[]>, targets: readonly number[] | VectorMatrix, options?: GPOptions): GPModel
```

**See Also:** [`gaussianProcessRegression`](../g-k/gaussianProcessRegression.md) · [`gpRegression`](../g-k/gpRegression.md)
<!-- END GENERATED -->

MATLAB-style Gaussian process regression model fit.

## Details

- `fitrgp(X, targets, options?)` fits the Gaussian process regression of the observation matrix `X` (rows are points) against the numeric targets and returns the `GPModel`: the chosen `kernel`, `basis` and `beta` (fixed mean part), the fitted `lengthScales`, `signalVariance` and `noiseVariance` (with `sigma`), the `logMarginalLikelihood`, `fittedValues`, `residuals`, `resubLoss` and the `predict(Xnew)` method.
- `predict(Xnew)` returns `{ mean, variance, std }` for each query row, using the fitted hyperparameters.
- `options` follows `GPOptions` (kernel name, basis, hyperparameter bounds, and optimization settings).

## Examples

### Basic Examples

```ts
const g = fitrgp([[0], [1], [2], [3]], [0, 1, 0, 1]);
g.predict([[1.5]]).mean[0]; // => 0.49999999999996875
```

## See Also

[`gaussianProcessRegression`](../g-k/gaussianProcessRegression.md) and [`gpRegression`](../g-k/gpRegression.md) are the aliases of the same fit under their Wolfram and MATLAB names.
