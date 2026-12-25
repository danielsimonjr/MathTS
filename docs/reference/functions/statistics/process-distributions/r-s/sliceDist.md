# sliceDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/process-distributions/process-slices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/process-distributions/process-slices.ts)

**Surfaces:** functions export

**Usage**

```ts
sliceDist(process: SliceableProcess, t: number): Distribution
sliceDist(process: SliceableProcess, t: readonly number[]): MultivariateNormalDistribution
```

**See Also:** [`stationaryDist`](stationaryDist.md)
<!-- END GENERATED -->

Distribution of the state of a stochastic process at a time, or jointly at several times of a Gaussian process.

## Details

- Supported processes with a known law: Wiener, geometric Brownian motion, Ornstein-Uhlenbeck, Cox-Ingersoll-Ross, Brownian bridge, fractional Brownian motion and noise, telegraph, random walk, Bernoulli, binomial, (inhomogeneous) Poisson, renewal with exponential waits, discrete and continuous Markov chains, hidden Markov (the emissions) and stationary linear time series without initial values; another process throws.
- A single `t` returns the law at that time; an array of times returns the joint law of a Gaussian process, with `mean` and `cov` (an exact Brownian bridge at [1, 2] has cov [[1, 1], [1, 2]])

## Examples

### Basic Examples

```ts
sliceDist(WienerProcess(1, 2), 4).mean; // => 4
sliceDist(PoissonProcess(3), 2).variance; // => 6
sliceDist(WienerProcess(), [1, 2]).cov; // => [[1, 1], [1, 2]]
```

## See Also

[`stationaryDist`](stationaryDist.md) gives the long run; [`reliabilityDist`](reliabilityDist.md) builds a lifetime from component lifetimes; [`makedist`](../../likelihood-estimation/m-p/makedist.md) builds a plain distribution object.
