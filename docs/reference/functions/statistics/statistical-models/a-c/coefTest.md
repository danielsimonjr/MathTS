# coefTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-inference.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-inference.ts)

**Surfaces:** functions export

**Usage**

```ts
coefTest(model: CoefTestModelInput, HInput?: NativeMatrixInput<number[][]>, cInput?: ScientificVector): CoefTestResult
```

**See Also:** [`coefCI`](coefCI.md) · [`designMatrix`](../d-e/designMatrix-2.md) · [`devianceTest`](../d-e/devianceTest.md) · [`glmval`](../g-k/glmval.md) · [`invpred`](../g-k/invpred.md) · [`polyconf`](../p-r/polyconf.md) · [`regress`](../p-r/regress.md) · [`regstats`](../p-r/regstats.md)
<!-- END GENERATED -->

Coefficient hypothesis test on a regression model: `H' b = c`.

## Details

- `coefTest(model, HInput?, cInput?)` tests the linear restriction `H' b = c` (default `c = 0`, default `H` selecting all slope terms) on the coefficient vector of the fitted model, giving the F statistic and its p-value with `df1 = rank(H)` and `df2 = model`'s residual df.
- The model input accepts the regression model objects, an `anovan` result (which carries its own design and error df), or a bare `{ designMatrix, residuals, coefficients, ... }` assembly.

## Examples

### Basic Examples

```ts
const m = LinearModel([[1], [2], [3], [4]], [2, 3.9, 6, 8.2]);
[Math.round(coefTest(m).fStat * 1e12) / 1e12, coefTest(m).df2]; // => [1863, 2]
```

## See Also

[`coefCI`](coefCI.md) gives the intervals, and [`linhyptest`](../l/linhyptest.md) the bare-estimate version.
