# fitlm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/linear-model.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/linear-model.ts)

**Surfaces:** functions export

**Usage**

```ts
fitlm(xOrTable: readonly (readonly number[])[] | readonly number[] | Float64Array, yOrFormula: readonly number[] | Float64Array, opts?: FitLmOptions): LinearModelClass
fitlm(data: LinearModelTabularData, formula: string, opts?: FitLmOptions): LinearModelClass
```

**See Also:** [`linhyptest`](../l/linhyptest.md)
<!-- END GENERATED -->

MATLAB-style multiple linear regression model object.

## Details

- `fitlm(xOrTable, yOrFormula, opts?)` fits `y` against the predictor columns (or a tabular dataset against a `formula` string) and returns the `LinearModelClass` with the fitted statistics: `coefficients` (an entry per term: `name`, `estimate`, `se`, `tStat`, `pValue`), `r2`, `adjR2`, `sse`, `mse`, `rmse`, `fStat`, `fPValue`, `anova`, `fitted`, `residuals`, `leverage`, `cooksDistance`, `aic`, `bic`, `logLikelihood` and `NumObservations`-style camelCase fields (`numObservations`).
- The tabular route takes `data` with column names and a `formula` string naming the response and predictors; the flat route takes an `n x d` matrix plus a response vector.
- Options follow `FitLmOptions` (model formula pieces, intercept inclusion, and so on).

## Examples

### Basic Examples

```ts
const m = fitlm([1, 2, 3, 4, 5], [2.1, 4, 5.9, 8.2, 9.8]);
Math.round(m.coefficients[1].estimate * 1e12) / 1e12; // => 1.96
m.r2; // => 0.9978181818181818
```

## See Also

[`ols`](../m-o/ols.md) is the plain function form, and [`linhyptest`](../l/linhyptest.md) tests linear hypotheses on its coefficients.
