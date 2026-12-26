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

- `survival(times, opts)` returns `{ time, survival, cumHazard, se, lower, upper, atRisk, events, censored, medianSurvival, evaluate }`; `evaluate(t)` gives the estimated survival probability at time `t`.
- Use at most one indicator vector. In `event`, 1 means an observed event and 0 means right-censored. In `censoring`, 1 means right-censored and 0 means an observed event. Without either vector, all times count as events.
- `weights` gives one strictly positive weight per time. `alpha` defaults to 0.05 for 95% pointwise confidence intervals. `confType` selects `'log-log'` (default), `'plain'` or `'log'`.

## Examples

### Basic Examples

```ts
const r = survival([1, 1.5, 2.5, 4, 6], { event: [1, 0, 1, 1, 1] });
r.time; // => [1, 2.5, 4, 6]
r.atRisk; // => [5, 3, 2, 1]
r.survival; // => [0.8, 0.5333333333333334, 0.2666666666666667, 0]
r.medianSurvival; // => 4
```

### Options

The same observation leaves follow-up at time 1.5. Censoring reduces the number at risk at the next event, while the survival estimate stays at 0.8 until then.

```ts
const fit = survival([1, 1.5, 2.5, 4, 6], { censoring: [0, 1, 0, 0, 0] });
fit.numCensored; // => 1
fit.evaluate(1.5); // => 0.8
fit.evaluate(2.5); // => 0.5333333333333334
```

## See Also

The Wolfram object form is [`survivalModelFit`](survivalModelFit.md); [`coxphfit`](coxphfit.md) fits a regression on the same times; [`distfcn`](distfcn.md) evaluates a fitted law.
