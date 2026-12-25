# TransformedProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
TransformedProcess(transform: (...args: number[]) => number, processes: StochasticProcessRef | readonly StochasticProcessRef[]): TransformedProcessSpec
```

**See Also:** [`BernoulliProcess`](../a-d/BernoulliProcess.md) · [`BinomialProcess`](../a-d/BinomialProcess.md) · [`BrownianBridgeProcess`](../a-d/BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](../a-d/CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](../a-d/CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](../a-d/ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](../a-d/CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](../a-d/DiscreteMarkovProcess.md)
<!-- END GENERATED -->

Spec object of a transformed process of base stochastic processes.

## Details

- `TransformedProcess(transform, processes)` builds the process whose value at `t` is `transform(X1(t), ..., Xk(t), t)` over the independent base processes `processes` (one spec or a list; a base process must carry `category: 'StochasticProcess'`).
- The spec exposes `transform`, `baseProcesses`, and `timeType` (`continuous` when any base is continuous).
- The moments return `NaN` because they do not follow from the base process parameters in general.

## Examples

### Basic Examples

```ts
const p = TransformedProcess((a, b) => a + b, [WienerProcess(), WienerProcess()]);
p.timeType; // => 'continuous'
```

## See Also

[`RandomFunction`](../q-s/RandomFunction.md) simulates the transformed paths.
