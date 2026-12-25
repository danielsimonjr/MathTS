# linearRegression

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/linear-regression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/linear-regression.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
linearRegression(x: Vec | VectorMatrix, y: Vec | VectorMatrix): LinregressResult
```

<!-- END GENERATED -->

Ordinary least-squares fit of a line, with the slope's inference (SciPy `linregress`).

## Details

- `linearRegression(x, y)` fits `y ~ slope * x + intercept` by least squares and returns `{ slope, intercept, rValue, rSquared, pValue, stdErr }`: Pearson's `r`, its square, the two-sided t test of `slope = 0` with `n - 2` degrees of freedom, and the residual-based standard error of the slope.
- The sums are pairwise (stable) and the residual sum of squares is summed from the residuals themselves — never as `syy - slope * sxy`, whose cancellation on a near-exact fit once produced a `NaN` slope standard error (#1280).
- Data of extreme magnitude is divided by its own exact power of two before the fit and the results are scaled back (also #1280); the correlation and p-value are unaffected by that scale.
- `x` and `y` must have equal length, `n >= 3` for the significance test, and a zero-variance predictor throws.

## Examples

### Basic Examples

```ts
const r = linearRegression([1, 2, 3, 4], [2.1, 3.9, 6.2, 7.8]);
[r.slope, r.intercept]; // => [1.94, 0.15]
[r.rValue, r.stdErr]; // => [0.9978283297548611, 0.09055385138137415]
```

## See Also

[`fitlm`](../f/fitlm.md) fits the multi-predictor model, and [`partialCorrelation`](../p-r/partialCorrelation.md) conditions pairwise correlations.
