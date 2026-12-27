# FractionalGaussianNoiseProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
FractionalGaussianNoiseProcess(h: number): FractionalGaussianNoiseProcessSpec
FractionalGaussianNoiseProcess(mu: number, sigma: number, h: number): FractionalGaussianNoiseProcessSpec
```

**See Also:** [`BernoulliProcess`](../a-d/BernoulliProcess.md) · [`BinomialProcess`](../a-d/BinomialProcess.md) · [`BrownianBridgeProcess`](../a-d/BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](../a-d/CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](../a-d/CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](../a-d/ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](../a-d/CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](../a-d/DiscreteMarkovProcess.md)
<!-- END GENERATED -->

Spec object of a fractional Gaussian noise process.

## Details

- `FractionalGaussianNoiseProcess(h)` or `FractionalGaussianNoiseProcess(mu, sigma, h)` builds the increments of a fractional Brownian motion with Hurst index `h` in `(0, 1)`: a discrete-time stationary Gaussian sequence.
- Its variance is `sigma^2` by construction at lag `0` and the lag-1 covariance is `sigma^2 / 2 * ((2)^(2h) - 2)` for the standard parameterization; `h = 1/2` gives uncorrelated (white) noise, `h > 1/2` long memory.

## Examples

### Basic Examples

```ts
const p = FractionalGaussianNoiseProcess(0.5);
[p.variance(), p.covariance(2, 1)]; // => [1, 0]
```

## See Also

[`FractionalBrownianMotionProcess`](FractionalBrownianMotionProcess.md) is the integrated process.
