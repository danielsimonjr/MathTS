# RenewalProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
RenewalProcess(renewalDist: DistLike): RenewalProcessSpec
```

**See Also:** [`BernoulliProcess`](../a-d/BernoulliProcess.md) · [`BinomialProcess`](../a-d/BinomialProcess.md) · [`BrownianBridgeProcess`](../a-d/BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](../a-d/CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](../a-d/CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](../a-d/ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](../a-d/CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](../a-d/DiscreteMarkovProcess.md)
<!-- END GENERATED -->

Spec object of a renewal process.

## Details

- `RenewalProcess(renewalDist)` builds the counting process whose inter-arrival times are i.i.d. `renewalDist` (a distribution object with strictly positive mean).
- The exact renewal function is only known in special cases, so the spec reports the asymptotic elementary-renewal-theorem moments: `mean(t) = t / E[R]` and `variance(t) = t * Var(R) / E[R]^3`, with matching covariance.
- The spec carries `renewalDistribution` and `asymptoticRate`.

## Examples

### Basic Examples

```ts
const p = RenewalProcess(exponentialDist(0.5));
[p.mean(4), p.variance(4)]; // => [2, 2]
```

## See Also

[`PoissonProcess`](../i-p/PoissonProcess.md) is the exponential-inter-arrival case, and [`CompoundRenewalProcess`](../a-d/CompoundRenewalProcess.md) adds sized jumps.
