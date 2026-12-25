# particleFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/recursive-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/recursive-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
particleFilter(stateTransitionFcn: ParticleTransition, measurementLikelihoodFcn: ParticleLikelihood, options: ParticleFilterOptions = {}): ParticleFilter
```

**See Also:** [`extendedKalmanFilter`](../e-h/extendedKalmanFilter.md) · [`unscentedKalmanFilter`](../t-z/unscentedKalmanFilter.md)
<!-- END GENERATED -->

Particle filter object.

## Details

- Call `initialize(N, mean, covariance)` or `initializeUniform(N, bounds)` first, then `predict()` and `correct(y)` for every sample.
- The functions act on one particle at a time, and the transition function draws its process noise from the `random` argument.
- `options.seed` makes a run reproducible, and `options` also sets the resampling policy and the estimation method.
- A measurement function returns a likelihood rather than a value.

## Examples

### Basic Examples

```ts
const pf = particleFilter(
  (x, r) => [0.9 * x[0] + 0.1 * r.normal()],
  (x, y) => Math.exp(-0.5 * ((y[0] - x[0]) / 0.2) ** 2),
  { seed: 1 }
).initialize(500, [0], 1);
pf.correct([0.4]).state.length; // => 1
```

## See Also

[`extendedKalmanFilter`](../e-h/extendedKalmanFilter.md), [`unscentedKalmanFilter`](../t-z/unscentedKalmanFilter.md).
