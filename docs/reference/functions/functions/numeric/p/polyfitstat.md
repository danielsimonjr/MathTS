# polyfitstat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/polynomial-regression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/polynomial-regression.ts)

**Surfaces:** functions export

**Usage**

```ts
polyfitstat(X: PredictorInput, Y: SplineVectorInput, terms: PolynomialTerms, conf = 0.95): PolynomialFitStatistics
```

**See Also:** [`polycoeff`](polycoeff.md) · [`polyfitc`](polyfitc.md)
<!-- END GENERATED -->

Full polynomial regression report.

## Details

- `polyfitstat(vx, vy, degree)` extends the coefficient table of `polyfitc` with the fit statistics: `rSquared`, `adjustedRSquared`, `predictedRSquared`, `press`, `stdError`, the ANOVA block (regression, residual, total) and the per-run diagnostics (leverage, studentized residuals, Cook's distance).
- Every entry of `coefficients` matches `polyfitc`'s rows, so the call returns the whole regression report in one object.

## Examples

### Basic Examples

A perfect parabola fit reports R-squared 1:

```ts
polyfitstat([0, 1, 2, 3], [0, 1, 4, 9], 2).rSquared; // => 1
polyfitstat([0, 1, 2, 3], [0, 1, 4, 9], 2).adjustedRSquared; // => 1
```

## See Also

[`polyfitc`](polyfitc.md) carries the coefficient table alone.
