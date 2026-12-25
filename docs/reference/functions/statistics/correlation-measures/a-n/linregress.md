# linregress

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-tests.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
linregress(x: Vec | VectorMatrix, y: Vec | VectorMatrix): LinRegressResult
linregress(x: NumericOrUnitVector, y: NumericOrUnitVector): UnitLinRegressResult
```

**See Also:** [`kendallTauTest`](kendallTauTest.md) · [`kendalltau`](kendalltau.md) · [`pearsonr`](../p-x/pearsonr.md) · [`spearmanr`](../p-x/spearmanr.md)
<!-- END GENERATED -->

OLS simple linear regression with inference (the SciPy form).

## Details

- `linregress(x, y)` returns `slope`, `intercept`, `rValue`, the slope `pValue` (t test, df = n - 2) and the two standard errors; a zero-variance predictor does not throw. Unit samples carry the slope unit of `y / x`.

## Examples

### Basic Examples

```ts
linregress([1, 2, 3, 4, 5], [2, 4, 6, 8, 10]); // => { slope: 2, intercept: 0, rValue: 1, pValue: 1.200421754876149e-30, stdErr: 0, interceptStdErr: 0 }
```

## See Also

[`pearsonr`](../p-x/pearsonr.md) tests the correlation alone; [`coefci`](../../experimental-design/a-e/coefci.md) widens the standard errors.
