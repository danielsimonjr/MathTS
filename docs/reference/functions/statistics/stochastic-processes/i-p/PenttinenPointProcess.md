# PenttinenPointProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
PenttinenPointProcess(mu: number, gamma: number, rp: number, d?: number): PenttinenPointProcessSpec
```

**See Also:** [`BinomialPointProcess`](../a-d/BinomialPointProcess.md) · [`CauchyPointProcess`](../a-d/CauchyPointProcess.md) · [`DiggleGatesPointProcess`](../a-d/DiggleGatesPointProcess.md) · [`DiggleGrattonPointProcess`](../a-d/DiggleGrattonPointProcess.md) · [`EstimatedPointProcess`](../e-h/EstimatedPointProcess.md) · [`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md) · [`GibbsPointProcess`](../e-h/GibbsPointProcess.md) · [`HardcorePointProcess`](../e-h/HardcorePointProcess.md)
<!-- END GENERATED -->

Spec object of a Penttinen point process.

## Details

- `PenttinenPointProcess(mu, gamma, rp, d?)` builds the Gibbs process whose pair interaction counts the overlap of the discs of radius `rp > 0` around two points, scaled by `gamma` in `(0, 1]` (Wolfram `PenttinenProcess`; dimension `d`, default `2`).
- The spec exposes `mu`, `gamma`, `rp` and `pairInteraction(r)`; the process simulates via the Gibbs sampler of [`RandomFunction`](../q-s/RandomFunction.md).

## Examples

### Basic Examples

```ts
const p = PenttinenPointProcess(2, 0.5, 0.2);
[p.mu, p.gamma, p.rp]; // => [2, 0.5, 0.2]
```

## See Also

[`StraussPointProcess`](../q-s/StraussPointProcess.md) penalizes by distance instead of overlap.
