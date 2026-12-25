# fitcox

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/survival-analysis/cox-model.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/survival-analysis/cox-model.ts)

**Surfaces:** functions export

**Usage**

```ts
fitcox(X: readonly (readonly number[])[] | readonly number[] | Float64Array, times: readonly number[] | Float64Array, opts?: CoxFitOptions): CoxModel
```

**See Also:** [`coxModelFit`](coxModelFit.md) · [`coxphfit`](coxphfit.md) · [`hazardratio`](hazardratio.md)
<!-- END GENERATED -->

Cox proportional hazards fit returning a model object.

## Details

- `fitcox(X, times, opts)` maximizes the partial log-likelihood by Newton steps; the `CoxModel` carries `coefficients`, `se`, `zStat`, `pValues`, `covb`, `logLikelihood`, `baselineHazard` and `distfcn` support.
- `opts` takes `censoring` or `event`, `ties` ('efron' or 'breslow'), `predictorNames`, `maxIter` and `tol`; the times must be non-negative and at least one event must be observed.

## Examples

### Basic Examples

```ts
const X = [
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
];
const m = fitcox(X, [2, 3, 3, 5, 7, 8, 10, 12, 14, 16], { event: [1, 1, 1, 0, 1, 1, 0, 1, 1, 0] });
m.coefficients; // => [1.3818068264504617, 1.2745881200008826]
distfcn(m, 'cdf', 5, [1, 0]); // => 0.39315887098121216
```

## See Also

{coxphfit@survival-analysis} is the list form; {hazardratio@survival-analysis} compares covariate profiles; {distfcn@survival-analysis} evaluates the model.
