# ItoProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
ItoProcess(spec: SDESpecOptions): ItoProcessSpec
ItoProcess(drift: (x: number, t: number) => number, diffusion: (x: number, t: number) => number, x0?: number, t0?: number, output?: (x: number, t: number) => number): ItoProcessSpec
```

**See Also:** [`BernoulliProcess`](../a-d/BernoulliProcess.md) · [`BinomialProcess`](../a-d/BinomialProcess.md) · [`BrownianBridgeProcess`](../a-d/BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](../a-d/CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](../a-d/CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](../a-d/ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](../a-d/CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](../a-d/DiscreteMarkovProcess.md)
<!-- END GENERATED -->

Spec object of an Itô stochastic differential equation process.

## Details

- `ItoProcess(drift, diffusion, x0?, t0?, output?)` or `ItoProcess({ drift, diffusion, x0?, t0?, output? })` builds `dX_t = drift(X_t, t) dt + diffusion(X_t, t) dW_t` from the start `x0` (default `0`) at time `t0` (default `0`); both coefficients are functions `(x, t) => number`.
- The optional `output` is a transformation `(x, t) => number` observed instead of the state.
- The mean, variance and covariance of a general SDE do not follow from the parameters, so they return `NaN`; simulate paths with [`RandomFunction`](../q-s/RandomFunction.md).
- [`WeakStationarity`](../t-w/WeakStationarity.md) and [`ToInvertibleTimeSeries`](../t-w/ToInvertibleTimeSeries.md) reject this kind for the same reason.

## Examples

### Basic Examples

```ts
const p = ItoProcess(
  (x, t) => 0,
  (x, t) => Math.abs(x) * 0.5 + 0.1,
  1
);
p.kind; // => 'ItoProcess'
```

## See Also

[`StratonovichProcess`](../q-s/StratonovichProcess.md) is the other calculus, and [`WienerProcess`](../t-w/WienerProcess.md) the linear special case.
