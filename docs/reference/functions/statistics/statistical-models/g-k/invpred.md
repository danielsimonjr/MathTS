# invpred

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-inference.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-inference.ts)

**Surfaces:** functions export

**Usage**

```ts
invpred(xInput: ScientificVector, yInput: ScientificVector, y0Input: number | ScientificVector, options?: InvPredOptions): InvPredResult
```

**See Also:** [`coefCI`](../a-c/coefCI.md) · [`coefTest`](../a-c/coefTest.md) · [`designMatrix`](../d-e/designMatrix-2.md) · [`devianceTest`](../d-e/devianceTest.md) · [`glmval`](glmval.md) · [`polyconf`](../p-r/polyconf.md) · [`regress`](../p-r/regress.md) · [`regstats`](../p-r/regstats.md)
<!-- END GENERATED -->

Inverse prediction (calibration) with its Fieller interval.

## Details

- `invpred(x, y, y0, options?)` fits the simple linear regression of the calibration data `x`, `y` and inverts it at the observed response `y0` (a scalar or vector): the estimate `xhat = (y0 - intercept) / slope` and the exact Fieller-type interval `lower`, `upper` per value.
- `options` carries `alpha` (default `0.05`) and `m` (the number of future `y0` readings averaged, default `1`).
- The result also carries `slope`, `intercept`, `stderr` and `df`.

## Examples

### Basic Examples

```ts
const r = invpred([1, 2, 3], [2, 4.1, 6], 10);
[Math.round(r.xhat[0] * 1e12) / 1e12, r.df]; // => [4.983333333333, 1]
```

## See Also

[`linearRegression`](../l/linearRegression.md) fits the line this inversion uses.
