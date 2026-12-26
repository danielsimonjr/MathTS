# nlmefit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/mixed-effects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/mixed-effects.ts)

**Surfaces:** functions export

**Usage**

```ts
nlmefit(X: SplineVectorInput, y: SplineVectorInput, group: readonly (string | number)[], V: readonly (readonly number[])[] | null, model: MixedEffectsModel<number>, beta0: SplineVectorInput, options?: NlmefitOptions): MixedEffectsResult
nlmefit(X: readonly (readonly number[])[], y: SplineVectorInput, group: readonly (string | number)[], V: readonly (readonly number[])[] | null, model: MixedEffectsModel<number[]>, beta0: SplineVectorInput, options?: NlmefitOptions): MixedEffect...
nlmefit(X: PredictorInput, y: SplineVectorInput, group: readonly (string | number)[], V: readonly (readonly number[])[] | null, model: MixedEffectsModel<number> | MixedEffectsModel<number[]>, beta0: SplineVectorInput, options: NlmefitOptions = ...
```

**See Also:** [`nlmefitsa`](nlmefitsa.md)
<!-- END GENERATED -->

Nonlinear mixed-effects model fit by Lindstrom-Bates (MATLAB `nlmefit`).

## Details

- `nlmefit(X, y, group, V, model, beta0, options?)` fits the nonlinear model `(phi, x, v) => y` whose parameters split into the fixed effects `beta0` and per-group random effects selected by `options.reParamsSelect`, maximizing the likelihood by the Lindstrom & Bates 1990 alternating procedure.
- `V` carries group predictors (or `null`); the result holds `beta`, the random-effects covariance, per-group effects and the statistics — `fit.stats.logl` among them — with `covPattern`, `paramTransform`, `approximationType`, `maxIter` and `tol` tuning the fit.

## Examples

### Basic Examples

Two subjects with one random slope:

```ts
const fit = nlmefit(
  [0, 1, 2, 3, 0, 1, 2, 3],
  [1, 2, 3.5, 4.8, 0.9, 1.9, 3.4, 4.6],
  [1, 1, 1, 1, 2, 2, 2, 2],
  null,
  (phi, t) => phi[0] * t + phi[1],
  [1, 1],
  { reParamsSelect: [0] }
);
fit.beta; // => [1.2750000000000177, 0.8499999999999627]
fit.stats.logl; // => 5.364834897071383
```

## See Also

[`nlmefitsa`](nlmefitsa.md) runs the SAEM sampler instead, and [`nlinfit`](nlinfit.md) fits without groups.
