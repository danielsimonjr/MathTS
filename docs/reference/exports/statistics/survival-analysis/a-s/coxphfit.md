# coxphfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/survival-analysis/cox-model.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/survival-analysis/cox-model.ts)

**Surfaces:** functions export

**Usage**

```ts
coxphfit(X: readonly (readonly number[])[] | readonly number[] | Float64Array, times: readonly number[] | Float64Array, opts?: CoxFitOptions): CoxPhFitResult
```

**See Also:** [`coxModelFit`](coxModelFit.md) · [`fitcox`](fitcox.md) · [`hazardratio`](hazardratio.md)
<!-- END GENERATED -->

Cox proportional hazards fit in the MATLAB list form.

## Details

- `coxphfit(X, times, opts)` returns `{ beta, logL, H, stats, model }`: the coefficients, the log-likelihood, `[time, cumulativeHazard]` pairs and the statistics `beta/se/z/p/covb`.
- Use at most one indicator vector. A 1 in `event` marks an observed event, while a 1 in `censoring` marks a right-censored time.
- Other options include `ties` ('efron' or 'breslow'), `predictorNames`, `maxIter` and `tol`.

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
const times = [2, 3, 3, 5, 7, 8, 10, 12, 14, 16];
const events = [1, 1, 1, 0, 1, 1, 0, 1, 1, 0];
const r = coxphfit(X, times, { event: events });
r.beta; // => [1.3818068264504617, 1.2745881200008826]
r.logL; // => -8.735448417085513
```

## See Also

[`fitcox`](fitcox.md) returns the object form of the same fit; [`coxModelFit`](coxModelFit.md) is the Wolfram form; [`hazardratio`](hazardratio.md) reads the coefficients.
