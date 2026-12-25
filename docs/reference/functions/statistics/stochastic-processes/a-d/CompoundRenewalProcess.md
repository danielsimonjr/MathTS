# CompoundRenewalProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
CompoundRenewalProcess(renewalDist: DistLike, jumpDist: DistLike): CompoundRenewalProcessSpec
```

**See Also:** [`BernoulliProcess`](BernoulliProcess.md) · [`BinomialProcess`](BinomialProcess.md) · [`BrownianBridgeProcess`](BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](CompoundPoissonProcess.md) · [`ContinuousMarkovProcess`](ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](DiscreteMarkovProcess.md) · [`FractionalBrownianMotionProcess`](../e-h/FractionalBrownianMotionProcess.md)
<!-- END GENERATED -->

Spec object of a compound renewal process.

## Details

- `CompoundRenewalProcess(renewalDist, jumpDist)` builds `X(t) = sum_{i <= N(t)} Y_i` where the inter-arrival times are `renewalDist` (positive mean) and the jumps `Y_i` are i.i.d. `jumpDist`.
- The spec carries `renewalDistribution` and `jumpDistribution`; its `mean(t)` is `E[Y] / E[R] * t` and `variance(t)` the elementary-renewal-theorem asymptotic rate times `t` (exact for exponential arrivals, approximate otherwise).

## Examples

### Basic Examples

```ts
const p = CompoundRenewalProcess(exponentialDist(1), normalDist(0, 1));
[p.mean(4), p.variance(4)]; // => [0, 4]
```

## See Also

[`RenewalProcess`](../q-s/RenewalProcess.md) drops the jumps, and [`CompoundPoissonProcess`](../a-d/CompoundPoissonProcess.md) is the Poisson-arrival case.
