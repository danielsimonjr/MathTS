# DiggleGatesPointProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
DiggleGatesPointProcess(mu: number, rho: number, d?: number): DiggleGatesPointProcessSpec
```

**See Also:** [`BinomialPointProcess`](BinomialPointProcess.md) · [`CauchyPointProcess`](CauchyPointProcess.md) · [`DiggleGrattonPointProcess`](DiggleGrattonPointProcess.md) · [`EstimatedPointProcess`](../e-h/EstimatedPointProcess.md) · [`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md) · [`GibbsPointProcess`](../e-h/GibbsPointProcess.md) · [`HardcorePointProcess`](../e-h/HardcorePointProcess.md) · [`InhomogeneousPoissonPointProcess`](../i-p/InhomogeneousPoissonPointProcess.md)
<!-- END GENERATED -->

Spec object of a Diggle-Gates smooth repulsion point process.

## Details

- `DiggleGatesPointProcess(mu, rho, d?)` builds the Gibbs process with pair interaction `h(r) = sin^2(pi * r / (2 * rho))` for `r < rho` and `1` for `r >= rho`, of activity `mu` and radius `rho` (both positive).
- The spec exposes `pairInteraction(r)` — the `h` of that formula — so the process simulates through the general Gibbs sampler of `RandomFunction` (Metropolis-Hastings over births, deaths and moves).

## Examples

### Basic Examples

```ts
const p = DiggleGatesPointProcess(2, 0.2);
[Math.round(p.pairInteraction(0.1) * 1e12) / 1e12, p.pairInteraction(0.3)]; // => [0.5, 1]
```

## See Also

[`DiggleGrattonPointProcess`](DiggleGrattonPointProcess.md) mixes a hard core with a power-law approach.
