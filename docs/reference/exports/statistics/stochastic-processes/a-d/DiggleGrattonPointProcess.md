# DiggleGrattonPointProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
DiggleGrattonPointProcess(mu: number, kappa: number, delta: number, rho: number, d?: number): DiggleGrattonPointProcessSpec
```

**See Also:** [`BinomialPointProcess`](BinomialPointProcess.md) · [`CauchyPointProcess`](CauchyPointProcess.md) · [`DiggleGatesPointProcess`](DiggleGatesPointProcess.md) · [`EstimatedPointProcess`](../e-h/EstimatedPointProcess.md) · [`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md) · [`GibbsPointProcess`](../e-h/GibbsPointProcess.md) · [`HardcorePointProcess`](../e-h/HardcorePointProcess.md) · [`InhomogeneousPoissonPointProcess`](../i-p/InhomogeneousPoissonPointProcess.md)
<!-- END GENERATED -->

Spec object of a Diggle-Gratton point process: hard core plus power-law interaction.

## Details

- `DiggleGrattonPointProcess(mu, kappa, delta, rho, d?)` builds the Gibbs process with pair interaction `h(r) = 0` for `r <= delta`, `((r - delta) / (rho - delta))^kappa` for `delta < r < rho`, and `1` for `r >= rho` — activity `mu`, exponent `kappa > 0`, hard-core radius `delta >= 0`, interaction radius `rho > delta` in `R^d` (default `d = 2`).
- `pairInteraction(r)` exposes the `h` of that formula; the process simulates through the Gibbs sampler of `RandomFunction`.

## Examples

### Basic Examples

```ts
const p = DiggleGrattonPointProcess(2, 2, 0.05, 0.2);
[p.pairInteraction(0.02), p.pairInteraction(0.2)]; // => [0, 1]
```

## See Also

[`HardcorePointProcess`](../e-h/HardcorePointProcess.md) is the pure hard core, and [`DiggleGatesPointProcess`](DiggleGatesPointProcess.md) the smooth alternative.
