# glmval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-inference.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-inference.ts)

**Surfaces:** functions export

**Usage**

```ts
glmval(bInput: ScientificVector, XInput: NativeMatrixInput<number[][]>, link: GlmLink | CustomGlmLink, stats?: GlmValStats, options?: GlmValOptions): GlmValResult
```

**See Also:** [`coefCI`](../a-c/coefCI.md) · [`coefTest`](../a-c/coefTest.md) · [`designMatrix`](../d-e/designMatrix-2.md) · [`devianceTest`](../d-e/devianceTest.md) · [`invpred`](invpred.md) · [`polyconf`](../p-r/polyconf.md) · [`regress`](../p-r/regress.md) · [`regstats`](../p-r/regstats.md)
<!-- END GENERATED -->

Evaluates a fitted GLM's linear predictor through the inverse link.

## Details

- `glmval(b, X, link, stats?, options?)` computes `yhat = linkinv(X * b)`: the coefficient vector `b`, design `X`, and link name (`'logit'`, `'log'`, `'identity'`, `'probit'`, `'loglog'`, `'comploglog'`, `'identitylog'`, a custom `{ link, linkinv, ... }` object, or MATLAB's `'identity'` etc.).
- The result is `GlmValResult` with `yhat` (one entry per design row); the optional `stats` (the `stats` output of [`glmfit`](glmfit.md)) adjusts the standard errors read through `options`.

## Examples

### Basic Examples

```ts
const r = glmval([-0.5, 0.4], [[1], [2]], 'logit');
Math.round(r.yhat[0] * 1e12) / 1e12; // => 0.475020812521
```

## See Also

[`glmfit`](glmfit.md) produces the estimates `b`.
