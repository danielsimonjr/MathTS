# StratonovichProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
StratonovichProcess(spec: SDESpecOptions): StratonovichProcessSpec
StratonovichProcess(drift: (x: number, t: number) => number, diffusion: (x: number, t: number) => number, x0?: number, t0?: number, output?: (x: number, t: number) => number): StratonovichProcessSpec
```

**See Also:** [`BernoulliProcess`](../a-d/BernoulliProcess.md) · [`BinomialProcess`](../a-d/BinomialProcess.md) · [`BrownianBridgeProcess`](../a-d/BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](../a-d/CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](../a-d/CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](../a-d/ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](../a-d/CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](../a-d/DiscreteMarkovProcess.md)
<!-- END GENERATED -->

Spec object of a Stratonovich stochastic differential equation process.

## Details

- `StratonovichProcess(drift, diffusion, x0?, t0?, output?)` or the spec-object form builds `dX_t = drift(X_t, t) dt + diffusion(X_t, t) o dW_t` with the same argument meaning as [`ItoProcess`](../i-p/ItoProcess.md).
- The spec additionally exposes `itoDrift(x, t)` — the equivalent Itô drift `a + 0.5 * b * db/dx` with a central finite-difference derivative — so the process can be simulated exactly with Itô-aware integrators (Heun, Milstein).
- Its own `mean`, `variance` and `covariance` are `NaN` like for an Ito process.

## Examples

### Basic Examples

```ts
const p = StratonovichProcess(
  (x, t) => 0,
  () => 1,
  1
);
p.itoDrift(2, 0); // => 0
```

## See Also

[`ItoProcess`](../i-p/ItoProcess.md) is the Itô-calculus form.
