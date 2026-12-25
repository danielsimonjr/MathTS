# coxModelFit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/survival-analysis/cox-model.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/survival-analysis/cox-model.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
coxModelFit(times: ArrayLike<f64>, events: ArrayLike<boolean | number>, covariates: readonly (readonly f64[])[] | ArrayLike<f64>, opts?: CoxModelFitOptions): CoxModelFitResult
```

**See Also:** [`coxphfit`](coxphfit.md) · [`fitcox`](fitcox.md) · [`hazardratio`](hazardratio.md)
<!-- END GENERATED -->

Cox proportional hazards fit in the Wolfram object form.

## Details

- `coxModelFit(times, events, covariates, opts?)` maximizes the Efron (default) or Breslow partial log-likelihood; `ties` selects the rule, `tol` and `maxIter` the iteration.
- The result carries `coefficients`, `hazardRatios`, `stdErrors`, `pValues`, `logLikelihood`, `nullLogLikelihood`, `likelihoodRatioStat`, `concordance`, `predictHazardRatio(profile)` and `predictSurvival(profile, t)`.

## Examples

### Basic Examples

```ts
const f = coxModelFit(
  [2, 3, 3, 5, 7, 8, 10, 12, 14, 16],
  [1, 1, 1, 0, 1, 1, 0, 1, 1, 0],
  [
    [1, 0.2],
    [1, -0.5],
    [0, 1.1],
    [0, -0.3],
    [1, 0.8],
    [0, 0.4],
    [1, -1],
    [0, -0.7],
    [0, 0.1],
    [0, -1.2],
  ],
  { ties: 'efron' }
);
f.coefficients; // => [1.3359200066025054, 1.2763219618531858]
f.logLikelihood; // => -8.586432991770424
f.concordance; // => 0.8857142857142857
```

## See Also

{fitcox@survival-analysis} is the MATLAB object form; {survivalModelFit@survival-analysis} fits without covariates.
