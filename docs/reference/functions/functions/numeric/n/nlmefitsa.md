# nlmefitsa

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/mixed-effects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/mixed-effects.ts)

**Surfaces:** functions export

**Usage**

```ts
nlmefitsa(X: SplineVectorInput, y: SplineVectorInput, group: readonly (string | number)[], V: readonly (readonly number[])[] | null, model: MixedEffectsModel<number>, beta0: SplineVectorInput, options?: NlmefitsaOptions): MixedEffectsResult
nlmefitsa(X: readonly (readonly number[])[], y: SplineVectorInput, group: readonly (string | number)[], V: readonly (readonly number[])[] | null, model: MixedEffectsModel<number[]>, beta0: SplineVectorInput, options?: NlmefitsaOptions): MixedEffe...
nlmefitsa(X: PredictorInput, y: SplineVectorInput, group: readonly (string | number)[], V: readonly (readonly number[])[] | null, model: MixedEffectsModel<number> | MixedEffectsModel<number[]>, beta0: SplineVectorInput, options: NlmefitsaOptions ...
```

**See Also:** [`nlmefit`](nlmefit.md)
<!-- END GENERATED -->

SAEM-estimated nonlinear mixed-effects fit (MATLAB `nlmefitsa`).

## Details

- `nlmefitsa(X, y, group, V, model, beta0, options?)` runs the stochastic approximation EM (SAEM) of Delyon, Lavielle and Moulines over the same model and inputs as `nlmefit`, replacing each likelihood ascent with simulated random effects; the result depends on `seed` only.
- `options.reParamsSelect`, `options.seed` and the MCMC burn-in/iteration knobs shape the sampler; the outputs match `nlmefit`'s shape.

## Examples

### Basic Examples

The same two-subject slope model under SAEM:

```ts
const fit = nlmefitsa(
  [0, 1, 2, 3, 0, 1, 2, 3],
  [1, 2, 3.5, 4.8, 0.9, 1.9, 3.4, 4.6],
  [1, 1, 1, 1, 2, 2, 2, 2],
  null,
  (phi, t) => phi[0] * t + phi[1],
  [1, 1],
  { reParamsSelect: [0], seed: 7 }
);
fit.beta; // => [1.2809596805230787, 0.8410604792153857]
```

## See Also

[`nlmefit`](nlmefit.md) is the deterministic counterpart, and [`nlinfit`](nlinfit.md) ignores the grouping.
