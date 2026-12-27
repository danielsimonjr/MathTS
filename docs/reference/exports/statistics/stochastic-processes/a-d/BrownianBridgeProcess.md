# BrownianBridgeProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
BrownianBridgeProcess(): BrownianBridgeProcessSpec
BrownianBridgeProcess(sigma: number): BrownianBridgeProcessSpec
BrownianBridgeProcess(t1: number, t2: number): BrownianBridgeProcessSpec
BrownianBridgeProcess(start: readonly [number, number], end: readonly [number, number]): BrownianBridgeProcessSpec
BrownianBridgeProcess(sigma: number, start: readonly [number, number], end: readonly [number, number]): BrownianBridgeProcessSpec
```

**See Also:** [`BernoulliProcess`](BernoulliProcess.md) · [`BinomialProcess`](BinomialProcess.md) · [`CompoundPoissonProcess`](CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](DiscreteMarkovProcess.md) · [`FractionalBrownianMotionProcess`](../e-h/FractionalBrownianMotionProcess.md)
<!-- END GENERATED -->

Spec object of a Brownian bridge pinned at two endpoints.

## Details

- `BrownianBridgeProcess()` covers the unit interval from `[0, 0]` to `[1, 0]` with `sigma = 1`; the other forms set `sigma` alone, the two times `[t1, 0]` to `[t2, 0]`, the two `[t, x]` endpoints, or `sigma` with both endpoints.
- `mean(t)` interpolates linearly between the endpoint values, `variance(t) = sigma^2 * (t - t1) * (t2 - t) / span`, and `covariance(s, t) = sigma^2 * (min(s, t) - t1) * (t2 - max(s, t)) / span`; times outside the interval throw `RangeError`.

## Examples

### Basic Examples

```ts
const p = BrownianBridgeProcess();
[p.t1, p.t2, p.sigma]; // => [0, 1, 1]
BrownianBridgeProcess(2, [0, 1], [1, 0]).variance(0.5); // => 1
```

## See Also

[`WienerProcess`](../t-w/WienerProcess.md) is the unpinned motion, and [`WeakStationarity`](../t-w/WeakStationarity.md) reports `false` for a bridge.
