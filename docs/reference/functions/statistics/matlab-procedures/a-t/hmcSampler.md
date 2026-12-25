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
