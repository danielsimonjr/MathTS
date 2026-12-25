# survivalModelFit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/survival-analysis/kaplan-meier.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/survival-analysis/kaplan-meier.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
survivalModelFit(input: ArrayLike<f64> | CensoredData, eventsOrOpts?: ArrayLike<boolean | number> | SurvivalModelFitOptions, maybeOpts?: SurvivalModelFitOptions): SurvivalModel
```

**See Also:** [`survival`](survival.md)
<!-- END GENERATED -->

Kaplan-Meier nonparametric survival model as an object with its functions.

## Details

- `survivalModelFit(times, events?, opts?)` computes the Kaplan-Meier estimator, the Nelson-Aalen cumulative hazard, the Greenwood standard errors and confidence bands; `confidence` (default 0.95) and `ciMethod` ('log' or 'linear') shape the bands.
- The model carries `times`, `survival`, `stdError`, `ciLower`, `ciUpper`, `median`, and the callables `survivalFunction(t)`, `cumulativeHazardFunction(t)`; it also accepts a `CensoredData` value.
- CensoredData values with left or interval observations throw, because Kaplan-Meier supports uncensored and right-censored observations only.

## Examples

### Basic Examples

```ts
const km = survivalModelFit([1, 2, 3, 4, 5, 6], [1, 1, 0, 1, 0, 1], { confidence: 0.95 });
km.times; // => [1, 2, 4, 6]
km.survival; // => [0.8333333333333334, 0.6666666666666667, 0.44444444444444453, 0]
km.survivalFunction(2.5); // => 0.6666666666666667
km.median; // => 4
```

## See Also

The MATLAB list form is {survival@survival-analysis}; {coxModelFit@survival-analysis} fits a model with covariates.
