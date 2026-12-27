# StraussHardcorePointProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
StraussHardcorePointProcess(mu: number, gamma: number, rh: number, rs: number, d?: number): StraussHardcorePointProcessSpec
```

**See Also:** [`BinomialPointProcess`](../a-d/BinomialPointProcess.md) · [`CauchyPointProcess`](../a-d/CauchyPointProcess.md) · [`DiggleGatesPointProcess`](../a-d/DiggleGatesPointProcess.md) · [`DiggleGrattonPointProcess`](../a-d/DiggleGrattonPointProcess.md) · [`EstimatedPointProcess`](../e-h/EstimatedPointProcess.md) · [`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md) · [`GibbsPointProcess`](../e-h/GibbsPointProcess.md) · [`HardcorePointProcess`](../e-h/HardcorePointProcess.md)
<!-- END GENERATED -->

Spec object of a Strauss hard-core point process.

## Details

- `StraussHardcorePointProcess(mu, gamma, rh, rs, d?)` builds the Gibbs process whose pair interaction is `0` for `r < rh` (the hard core, `rs >= rh` required), `gamma` for `rh <= r <= rs`, and `1` beyond — activity `mu`, interaction weight `gamma >= 0`, radius `rs` in dimension `d` (default `2`).
- The spec exposes `mu`, `gamma`, `rh`, `rs` and `pairInteraction`, and simulates via the Gibbs sampler of [`RandomFunction`](../q-s/RandomFunction.md).

## Examples

### Basic Examples

```ts
const p = StraussHardcorePointProcess(2, 0.5, 0.05, 0.2);
[p.rh, p.rs]; // => [0.05, 0.2]
```

## See Also

[`StraussPointProcess`](StraussPointProcess.md) drops the hard core, and [`HardcorePointProcess`](../e-h/HardcorePointProcess.md) has no soft band.
