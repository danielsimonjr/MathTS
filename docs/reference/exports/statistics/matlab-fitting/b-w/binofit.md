# binofit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/fit-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/fit-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
binofit(x: number, n: number, options?: number | Pick<FitEstimateOptions, 'alpha'>): ScalarFitEstimate
binofit(x: ArrayLike<number>, n: number | ArrayLike<number>, options?: number | Pick<FitEstimateOptions, 'alpha'>): [phat: number[], pci: [number, number][]]
```

**See Also:** [`betafit`](betafit.md) · [`evfit`](evfit.md) · [`exponentialFit`](exponentialFit.md) · [`gamfit`](gamfit.md) · [`gevfit`](gevfit.md) · [`gpfit`](gpfit.md) · [`lognfit`](lognfit.md) · [`nbinfit`](nbinfit.md)
<!-- END GENERATED -->

Success probability of binomial counts, with the exact Clopper-Pearson limits.

## Details

- Each count is a separate experiment: arrays give `parmhat` as an array and `parmci` as one `[lower, upper]` row per count. `fitdist(data, 'Binomial', { ntrials })` pools the counts instead.

## Examples

### Basic Examples

```ts
binofit(3, 10); // => [0.3, [0.06673951117773458, 0.6524528500599974]]
```

## See Also

[`proportionCI`](../../tests-of-significance/a-p/proportionCI.md) gives the interval alone; [`binomialPMF`](../../api-bindings/b-s/binomialPMF.md) is the mass.
