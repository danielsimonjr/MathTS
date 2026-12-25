# regstats

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-inference.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-inference.ts)

**Surfaces:** functions export

**Usage**

```ts
regstats(responses: ScientificVector, dataInput: NativeMatrixInput<number[][]>, model?: DesignModelSpec): RegStatsResult
```

**See Also:** [`coefCI`](../a-c/coefCI.md) · [`coefTest`](../a-c/coefTest.md) · [`designMatrix`](../d-e/designMatrix-2.md) · [`devianceTest`](../d-e/devianceTest.md) · [`glmval`](../g-k/glmval.md) · [`invpred`](../g-k/invpred.md) · [`polyconf`](polyconf.md) · [`regress`](regress.md)
<!-- END GENERATED -->

Per-observation regression diagnostics.

## Details

- `regstats(responses, data, model?)` expands the predictor matrix `data` with [`x2fx`](../t-x/x2fx.md) to the model terms (`'linear'` default), fits by thin QR, and returns the full diagnostics: `beta`, `covb`, `yhat`, `r`, `mse`, `rsquare`, `adjrsquare`, `leverage`, `hatmat`, the leave-one-out set `s2_i`, `beta_i`, the studentized residuals `standres` and `studres`, `dfbetas`, `dffit`, `dffits`, `covratio`, `cookd`, `tstat`, `fstat` and `dwstat`.
- More observations than design columns are required; the `Q` and `R` factors of the design are part of the result.

## Examples

### Basic Examples

```ts
const r = regstats([2, 3.9, 6, 7.9], [[2], [3], [5], [6]], 'linear');
Math.round(r.beta[1] * 1e12) / 1e12; // => 1.39
```

## See Also

[`regress`](regress.md) is the interval-focused fit, and [`designMatrix`](../d-e/designMatrix-2.md) expands the same terms.
