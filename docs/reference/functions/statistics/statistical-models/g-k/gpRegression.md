# gpRegression

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/gaussian-process.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/gaussian-process.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gpRegression(XInput: NativeMatrixInput<readonly (readonly number[])[]>, targets: readonly number[] | VectorMatrix, options?: GPOptions): GPModel
```

**See Also:** [`fitrgp`](../f/fitrgp.md) · [`gaussianProcessRegression`](gaussianProcessRegression.md)
<!-- END GENERATED -->

Gaussian process regression fit (MATLAB `gpRegression` name of `fitrgp`).

## Details

- `gpRegression(X, targets, options?)` is the same fit as [`fitrgp`](../f/fitrgp.md) under the MATLAB-facing name; the returned `GPModel` and its `predict` method match the other entries of this page family.
- `options` follows `GPOptions`.

## Examples

### Basic Examples

```ts
const g = gpRegression([[0], [1], [2], [3]], [0, 1, 0, 1]);
g.predict([[1.5]]).mean[0]; // => 0.4826030256112993
```

## See Also

[`fitrgp`](../f/fitrgp.md) documents the model object in full.
