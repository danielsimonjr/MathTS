# regress

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-inference.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-inference.ts)

**Surfaces:** functions export

**Usage**

```ts
regress(yInput: ScientificVector, XInput: NativeMatrixInput<number[][]>, alpha?: number): RegressResult
```

**See Also:** [`coefCI`](../a-c/coefCI.md) · [`coefTest`](../a-c/coefTest.md) · [`designMatrix`](../d-e/designMatrix-2.md) · [`devianceTest`](../d-e/devianceTest.md) · [`glmval`](../g-k/glmval.md) · [`invpred`](../g-k/invpred.md) · [`polyconf`](polyconf.md) · [`regstats`](regstats.md)
<!-- END GENERATED -->

MATLAB-`regress`-shaped multiple linear regression.

## Details

- `regress(y, X, alpha?)` fits the response `y` against the full design matrix `X` (the caller owns the intercept column) and returns `{ b, bint, r, rint, stats }`: the coefficients, their confidence intervals at `alpha` (default `0.05`), the residuals and their intervals, and the summary `[R2, F, pValue, errorVariance]`.

## Examples

### Basic Examples

```ts
const r = regress(
  [2, 3.9, 6, 7.9],
  [
    [1, 1],
    [1, 2],
    [1, 3],
    [1, 4],
  ],
  0.05
);
[Math.round(r.b[1] * 1e12) / 1e12, r.stats.length]; // => [1.98, 4]
```

## See Also

[`regstats`](regstats.md) reports per-observation diagnostics of the same fit.
