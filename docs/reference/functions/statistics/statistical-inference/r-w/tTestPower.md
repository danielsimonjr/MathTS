# tTestPower

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/power-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/power-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
tTestPower(effectSize: number, nobsOrPower: number, alpha: number, opts?: TTestPowerOptions): number
```

<!-- END GENERATED -->

Statistical power of a two-sample t-test with equal group sizes.

## Details

- `tTestPower(effectSize, nobs, alpha)` treats the standardized effect as a Student-t statistic with `df = 2*(nobs - 1)` and noncentrality `effectSize * sqrt(nobs/2)`, and returns the two-sided power, matching `statsmodels tt_ind_solve_power` with equal groups.
- `alternative` selects `'two-sided'` (default), `'larger'` or `'smaller'`.
- `{ solveFor: 'nobs' }` inverts the question: the second argument is the target power and the function solves for the per-group sample size by bisection.
- `alpha` must lie in `(0, 1)`; in the default form `nobs` must exceed 1; in the `'nobs'` form the target power must lie in `(0, 1)` and the effect size must not be 0. Each violation throws an `Error`, and an unreachable target raises at `nobs = 1e7`.

## Options

- `solveFor` - `'power'` (default) reads the second argument as the per-group sample size; `'nobs'` solves for it.
- `alternative` - `'two-sided'` (default), `'larger'` or `'smaller'`.

## Examples

### Basic Examples

```ts
tTestPower(0.5, 64, 0.05); // => 0.80145955792225432
tTestPower(0.5, 0.8, 0.05, { solveFor: 'nobs' }); // => 63.765610190952074
```

## See Also

[`noncentralTCDF`](../f-q/noncentralTCDF.md) is the law the power integral reads; [`cohensD`](../a-e/cohensD.md) estimates the effect size the power assumes.
