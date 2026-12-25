# TelegraphProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
TelegraphProcess(rate: number, x0?: 1 | -1 | 'stationary'): TelegraphProcessSpec
```

**See Also:** [`BernoulliProcess`](../a-d/BernoulliProcess.md) · [`BinomialProcess`](../a-d/BinomialProcess.md) · [`BrownianBridgeProcess`](../a-d/BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](../a-d/CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](../a-d/CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](../a-d/ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](../a-d/CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](../a-d/DiscreteMarkovProcess.md)
<!-- END GENERATED -->

Spec object of a telegraph (random telegraph signal) process.

## Details

- `TelegraphProcess(rate, x0?)` flips the sign of its value at each event of a Poisson process of rate `rate > 0`; `x0` is `1` (default), `-1`, or `'stationary'` for the equal-odds start.
- `mean(t) = x0 * exp(-2 * rate * t)` (`0` in the stationary start), `variance(t) = 1 - exp(-4 * rate * t)` (`1` stationary), and the covariance decays as `exp(-2 * rate * gap)`.

## Examples

### Basic Examples

```ts
const p = TelegraphProcess(1);
[p.mean(1), p.variance(1)]; // => [0.1353352832366127, 0.9816843611112658]
TelegraphProcess(1, 'stationary').mean(3); // => 0
```

## See Also

[`WeakStationarity`](../t-w/WeakStationarity.md) accepts only the stationary start.
