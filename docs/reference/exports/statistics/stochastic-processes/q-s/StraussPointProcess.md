# StraussPointProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
StraussPointProcess(mu: number, gamma: number, rs: number, d?: number): StraussPointProcessSpec
```

**See Also:** [`BinomialPointProcess`](../a-d/BinomialPointProcess.md) · [`CauchyPointProcess`](../a-d/CauchyPointProcess.md) · [`DiggleGatesPointProcess`](../a-d/DiggleGatesPointProcess.md) · [`DiggleGrattonPointProcess`](../a-d/DiggleGrattonPointProcess.md) · [`EstimatedPointProcess`](../e-h/EstimatedPointProcess.md) · [`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md) · [`GibbsPointProcess`](../e-h/GibbsPointProcess.md) · [`HardcorePointProcess`](../e-h/HardcorePointProcess.md)
<!-- END GENERATED -->

Spec object of a Strauss pairwise-interaction point process.

## Details

- `StraussPointProcess(mu, gamma, rs, d?)` builds the Gibbs process of activity `mu` whose pair interaction is `h(r) = gamma` for `r <= rs` and `1` beyond; `mu > 0`, `gamma` in `[0, 1]` (larger values destabilize the process) and `rs >= 0` in dimension `d` (default `2`).
- The spec exposes `mu`, `gamma`, `rs` and `pairInteraction(r)`, and simulates via birth-death-move Metropolis-Hastings through [`RandomFunction`](../q-s/RandomFunction.md).

## Examples

### Basic Examples

```ts
const p = StraussPointProcess(2, 0.5, 0.2);
[p.mu, p.gamma]; // => [2, 0.5]
RandomFunction(
  p,
  [
    [0, 1],
    [0, 1],
  ],
  { seed: 1, mcmcSteps: 200 }
).points.length; // >= 0
```

## See Also

[`StraussHardcorePointProcess`](StraussHardcorePointProcess.md) adds the hard core, and [`GibbsPointProcess`](../e-h/GibbsPointProcess.md) states the pair interaction directly.
