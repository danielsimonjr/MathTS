# x2fx

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-inference.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-inference.ts)

**Surfaces:** functions export

**Usage**

```ts
x2fx(XInput: NativeMatrixInput<number[][]>, model?: DesignModelSpec): number[][]
```

**See Also:** [`coefCI`](../a-c/coefCI.md) · [`coefTest`](../a-c/coefTest.md) · [`designMatrix`](../d-e/designMatrix-2.md) · [`devianceTest`](../d-e/devianceTest.md) · [`glmval`](../g-k/glmval.md) · [`invpred`](../g-k/invpred.md) · [`polyconf`](../p-r/polyconf.md) · [`regress`](../p-r/regress.md)
<!-- END GENERATED -->

Expands predictors to the design terms of a MATLAB model string.

## Details

- `x2fx(X, model?)` expands the predictor matrix `X` to the design columns of the model spec: `'constant'`, `'linear'` (default: intercept plus each predictor), `'interaction'` (plus the pairwise products), `'interactions'`, `'purequadratic'` (plus the squares) and `'quadratic'` (linear, interaction and squares); a term matrix (`m x p` integer exponents) is also accepted.
- The result is the plain `n x m` design matrix; [`designMatrix`](../d-e/designMatrix-2.md) wraps it with term names.

## Examples

### Basic Examples

```ts
x2fx(
  [
    [1, 2],
    [3, 4],
  ],
  'interaction'
); // => [[1, 1, 2, 2], [1, 3, 4, 12]]
```

## See Also

[`designMatrix`](../d-e/designMatrix-2.md) adds term names and categorical coding.
