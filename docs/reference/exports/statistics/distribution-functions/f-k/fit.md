# fit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/fit-generic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/fit-generic.ts)

**Surfaces:** functions export

**Usage**

```ts
fit(dist: FitFamilyName | CustomFitSpec, data: NumericSequence, boundsOrOpts?: FitBounds | FitOptions, opts?: FitOptions): FitResult
```

**See Also:** [`AlternativeHypothesis`](../a-b/AlternativeHypothesis.md) · [`BarlowProschanImportance`](../a-b/BarlowProschanImportance.md) · [`ConfidenceLevel`](../c-e/ConfidenceLevel.md) · [`ConfidenceTransform`](../c-e/ConfidenceTransform.md) · [`rvAbs`](../r-w/rvAbs.md) · [`statsAbs`](../r-w/statsAbs.md)
<!-- END GENERATED -->

Generic maximum-likelihood fit over 19 named distributions or a custom log-density with box bounds.

## Details

- `fit(family, data)` returns `{ params, paramVector, logLikelihood, nllf, aic, bic, success, iterations }`; closed-form families report `iterations = 0`.
- The bound-arg form is `fit(family, data, bounds?, opts?)` with named or positional `{ bounds, guess, tol, maxIter }`; a custom family passes `{ paramNames, logPdf | pdf, initialGuess?, bounds? }`.
- Families: normal, exponential, lognormal, poisson, gamma, beta, weibull, uniform, cauchy, laplace, logistic, pareto, rayleigh, gumbel, invgauss, chi2, t, binomial, geometric.

## Examples

### Basic Examples

```ts
fit('normal', [1, 2, 3, 4, 5]).params; // => {loc: 3, scale: 1.4142135623730951}
fit('exponential', [1, 2, 3, 4, 5]).logLikelihood; // => -10.493061443340547
```

## See Also

[`fitDistribution`](fitDistribution.md) fits the family set through a name too, and [`truncate`](../r-w/truncate.md) adapts a fitted law to an interval.
