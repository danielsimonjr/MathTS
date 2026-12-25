# stepwisefit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-fitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-fitting.ts)

**Surfaces:** functions export

**Usage**

```ts
stepwisefit(XInput: NativeMatrixInput<number[][]>, yInput: ScientificVector, options?: StepwiseFitOptions): StepwiseFitResult
```

**See Also:** [`CensoredLinearModel`](../a-c/CensoredLinearModel.md) · [`GeneralizedLinearModel`](../g-k/GeneralizedLinearModel.md) · [`LinearModel`](../l/LinearModel.md) · [`MultinomialRegression`](../m-o/MultinomialRegression.md) · [`fitglm`](../f/fitglm.md) · [`fitlmcens`](../f/fitlmcens.md) · [`fitmnr`](../f/fitmnr.md) · [`fitrqlinear`](../f/fitrqlinear.md)
<!-- END GENERATED -->

MATLAB-style stepwise predictor selection (function result).

## Details

- `stepwisefit(X, y, options?)` runs the stepwise in/out selection over the columns of the design `X` against the response `y` (entry criterion `options.penter`, removal `options.premove`).
- The result is `{ b, se, pval, inmodel, stats, nextstep, history }`: the per-column estimates `b` (zeros where excluded), their standard errors and p-values, the `inmodel` flags, the full diagnostics in `stats`, the suggested `nextstep`, and the `history` of the search.

## Examples

### Basic Examples

```ts
const r = stepwisefit(
  [
    [1, 2],
    [2, 3],
    [3, 5],
    [4, 5],
    [5, 7],
  ],
  [2.5, 4, 6.5, 7.5, 10]
);
[r.b.map((v) => Number(Math.round(v * 100) / 100)), r.inmodel]; // => [[0.95, 0.75], [true, true]]
```

## See Also

[`stepwiselm`](stepwiselm.md) wraps the same search in a model object.
