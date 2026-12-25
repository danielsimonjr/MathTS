# survival

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/survival-analysis/kaplan-meier.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/survival-analysis/kaplan-meier.ts)

**Surfaces:** functions export

**Usage**

```ts
survival(times: readonly number[] | Float64Array, opts?: SurvivalOptions): SurvivalResult
```

**See Also:** [`survivalModelFit`](survivalModelFit.md)
<!-- END GENERATED -->

Kaplan-Meier survival curve, Nelson-Aalen cumulative hazard and Greenwood bounds of right-censored times.

## Details

- `survival(times, opts)` returns `{ time, survival, cumHazard, se, lower, upper, atRisk, events, censored, medianSurvival, evaluate }`; `evaluate(point, fn)` evaluates the curve.
- `censoring` (`1` event, `0` censored) or the Wolfram form `event` marks the observations; `weights` gives one strictly positive weight per time, `alpha` (default 0.05) the bound level and `confType` the bound method.

## Examples

### Basic Examples

```ts
const r = survival([1, 1.5, 2.5, 4, 6], [1, 0, 1, 1, 1]);
r.survival; // => [0.8, 0.6000000000000001, 0.4000000000000001, 0.20000000000000004, 0]
r.cumHazard; // => [0.2, 0.45, 0.7833333333333333, 1.2833333333333332, 2.283333333333333]
```

## See Also

The Wolfram object form is {survivalModelFit@survival-analysis}; {coxphfit@survival-analysis} fits a regression on the same times; {distfcn@survival-analysis} evaluates a fitted law.
