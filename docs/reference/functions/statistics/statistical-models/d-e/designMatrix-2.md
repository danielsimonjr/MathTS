# designMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-inference.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-inference.ts)

**Surfaces:** functions export

**Usage**

```ts
designMatrix(XInput: NativeMatrixInput<number[][]>, options?: DesignMatrixOptions): DesignMatrixResult
```

**See Also:** [`coefCI`](../a-c/coefCI.md) · [`coefTest`](../a-c/coefTest.md) · [`devianceTest`](devianceTest.md) · [`glmval`](../g-k/glmval.md) · [`invpred`](../g-k/invpred.md) · [`polyconf`](../p-r/polyconf.md) · [`regress`](../p-r/regress.md) · [`regstats`](../p-r/regstats.md)
<!-- END GENERATED -->

Regression design matrix with term metadata.

## Details

- `designMatrix(X, options?)` expands the predictor matrix `X` to the model terms of `options.model` (the `x2fx` model strings, default `'linear'`), optionally dummy- or effects-encodes `options.categoricalVars` with `options.coding`, prepends the intercept column unless `options.intercept` is `false`, and names each design column from `options.varNames`.
- The result is `{ matrix, design, terms, termNames }`; `matrix` and `design` are the same `n x m` array.

## Examples

### Basic Examples

```ts
const r = designMatrix(
  [
    [1, 2],
    [3, 4],
  ],
  'linear'
);
[r.matrix[0], r.termNames]; // => [[1, 1, 2], ['(Intercept)', 'x1', 'x2']]
```

## See Also

[`x2fx`](../t-x/x2fx.md) is the bare expansion, and [`regstats`](../p-r/regstats.md) consumes the design.
