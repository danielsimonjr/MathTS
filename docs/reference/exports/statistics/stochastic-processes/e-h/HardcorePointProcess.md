# HardcorePointProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
HardcorePointProcess(mu: number, rh: number, d?: number): HardcorePointProcessSpec
```

**See Also:** [`BinomialPointProcess`](../a-d/BinomialPointProcess.md) · [`CauchyPointProcess`](../a-d/CauchyPointProcess.md) · [`DiggleGatesPointProcess`](../a-d/DiggleGatesPointProcess.md) · [`DiggleGrattonPointProcess`](../a-d/DiggleGrattonPointProcess.md) · [`EstimatedPointProcess`](EstimatedPointProcess.md) · [`FindPointProcessParameters`](FindPointProcessParameters.md) · [`GibbsPointProcess`](GibbsPointProcess.md) · [`InhomogeneousPoissonPointProcess`](../i-p/InhomogeneousPoissonPointProcess.md)
<!-- END GENERATED -->

Spec object of a hard-core Gibbs point process.

## Details

- `HardcorePointProcess(mu, rh, d?)` builds the process of activity `mu` with pair interaction `h(r) = 0` for `r < rh` and `1` otherwise — no two points come closer than the hard-core radius `rh` (a non-negative number; default dimension `2`).
- The spec exposes `mu`, `rh`, `pairInteraction` and a `ripleyK` of `NaN` (no closed form).
- The process simulates via birth-death-move Metropolis-Hastings through [`RandomFunction`](../q-s/RandomFunction.md), and [`FindPointProcessParameters`](FindPointProcessParameters.md) estimates `rh` as the smallest observed gap.

## Examples

### Basic Examples

```ts
const p = HardcorePointProcess(1, 0.1);
[p.mu, p.rh, p.dimension]; // => [1, 0.1, 2]
```

## See Also

[`StraussPointProcess`](../q-s/StraussPointProcess.md) softens the rejection into a [`gamma`](../../api-bindings/b-s/gamma.md) penalty.
