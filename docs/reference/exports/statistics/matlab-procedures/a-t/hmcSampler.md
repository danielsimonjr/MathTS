# hmcSampler

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-procedures/hamiltonian-sampler.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-procedures/hamiltonian-sampler.ts)

**Surfaces:** functions export

**Usage**

```ts
hmcSampler(logpdf: LogDensityWithGradient, startPoint: ArrayLike<number>, options?: HmcSamplerOptions & { useNumericalGradient?: false; }): HamiltonianSampler
hmcSampler(logpdf: LogDensity, startPoint: ArrayLike<number>, options: HmcSamplerOptions & { useNumericalGradient: true; }): HamiltonianSampler
```

<!-- END GENERATED -->

Hamiltonian Monte Carlo sampler over a log density.

## Details

- `hmcSampler(logpdf, startPoint, options?)`: `logpdf` returns `[logpdf, gradient]`, or the density alone with `useNumericalGradient: true`; `stepSize`, `numSteps`, `massVector` and `jitterMethod` set the dynamics.
- A usual run is the `estimateMAP` start point, `tuneSampler`, then one or more `drawSamples` chains checked with `diagnostics`.

## Examples

### Basic Examples

```ts
const sampler = hmcSampler((x) => [-(x[0] ** 2) / 2, [-x[0]]], [1]);
sampler.drawSamples({ numSamples: 500, seed: 1 }).chain.length; // => 500
```

## See Also

[`bootstrp`](bootstrp.md) resamples data instead of a density; [`mhsample`](../../matlab-simulation/m-s/mhsample.md) is the Metropolis-Hastings form.
