# FractionalBrownianMotionProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
FractionalBrownianMotionProcess(h: number): FractionalBrownianMotionProcessSpec
FractionalBrownianMotionProcess(mu: number, sigma: number, h: number): FractionalBrownianMotionProcessSpec
```

**See Also:** [`BernoulliProcess`](../a-d/BernoulliProcess.md) · [`BinomialProcess`](../a-d/BinomialProcess.md) · [`BrownianBridgeProcess`](../a-d/BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](../a-d/CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](../a-d/CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](../a-d/ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](../a-d/CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](../a-d/DiscreteMarkovProcess.md)
<!-- END GENERATED -->

Spec object of a fractional Brownian motion process.

## Details

- `FractionalBrownianMotionProcess(h)` or `FractionalBrownianMotionProcess(mu, sigma, h)` builds the centered, self-similar Gaussian process with Hurst index `h` in `(0, 1)` (`h = 1/2` recovers ordinary Brownian motion), drift `mu` and volatility `sigma`.
- `mean(t) = mu * t` and `covariance(s, t) = sigma^2 / 2 * (s^(2h) + t^(2h) - |s - t|^(2h))`; a Hurst index outside `(0, 1)` throws `RangeError`.

## Examples

### Basic Examples

```ts
const p = FractionalBrownianMotionProcess(0.5);
[p.covariance(2, 1), p.covariance(3, 2)]; // => [1, 2]
FractionalBrownianMotionProcess(0, 2, 0.5).h; // => 0.5
```

## See Also

[`FractionalGaussianNoiseProcess`](../e-h/FractionalGaussianNoiseProcess.md) is its increments process.
