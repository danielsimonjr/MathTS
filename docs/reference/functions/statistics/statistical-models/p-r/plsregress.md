# plsregress

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/multivariate-decomposition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/multivariate-decomposition.ts)

**Surfaces:** functions export

**Usage**

```ts
plsregress(XInput: NativeMatrixInput<number[][]>, YInput: NativeMatrixInput<number[][]> | ScientificVector, ncomp?: number, options?: PlsRegressOptions): PlsRegressResult
```

**See Also:** [`cmdscale`](../a-c/cmdscale.md) · [`factoran`](../f/factoran.md) · [`mdscale`](../m-o/mdscale.md) · [`nnmf`](../m-o/nnmf.md) · [`pcacov`](pcacov.md) · [`pcares`](pcares.md) · [`ppca`](ppca.md) · [`rotatefactors`](rotatefactors.md)
<!-- END GENERATED -->

Partial least squares regression.

## Details

- `plsregress(X, Y, ncomp?, options?)` decomposes the predictor matrix `X` and response matrix `Y` into `ncomp` (default `min(n - 1, p)`) components and returns `{ XL, YL, XS, YS, BETA, ... }`: the loading matrices, the scaled scores, the regression coefficients (`(p + 1) x d` with the intercept row first, unless `options.Intercept` is `false`), and the fitted statistics.
- `options` follows `PlsRegressOptions` (centering, scaling).

## Examples

### Basic Examples

```ts
const r = plsregress(
  [
    [1, 2],
    [2, 3],
    [3, 5],
    [4, 5],
  ],
  [[2], [4], [6], [8]],
  1
);
r.BETA.length; // => 3
```

## See Also

[`nnmf`](../m-o/nnmf.md) is the unsupervised decomposition of the same family.
