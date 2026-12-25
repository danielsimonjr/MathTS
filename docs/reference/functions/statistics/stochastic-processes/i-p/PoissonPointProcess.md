# PoissonPointProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
PoissonPointProcess(mu: number, d?: number): PoissonPointProcessSpec
```

**See Also:** [`BinomialPointProcess`](../a-d/BinomialPointProcess.md) · [`CauchyPointProcess`](../a-d/CauchyPointProcess.md) · [`DiggleGatesPointProcess`](../a-d/DiggleGatesPointProcess.md) · [`DiggleGrattonPointProcess`](../a-d/DiggleGrattonPointProcess.md) · [`EstimatedPointProcess`](../e-h/EstimatedPointProcess.md) · [`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md) · [`GibbsPointProcess`](../e-h/GibbsPointProcess.md) · [`HardcorePointProcess`](../e-h/HardcorePointProcess.md)
<!-- END GENERATED -->

Spec object of a homogeneous Poisson point process.

## Details

- `PoissonPointProcess(mu, d?)` builds the process of intensity `mu > 0` in dimension `d` (default `2`).
- The spec exposes `intensity()` and `ripleyK(r) = v_d * r^d` (`v_d` the unit-ball volume).
- [`RandomFunction`](../q-s/RandomFunction.md) samples the points independently uniform inside a region.

## Examples

### Basic Examples

```ts
const p = PoissonPointProcess(3);
[p.intensity(), p.ripleyK(0.1)]; // => [3, 0.03141592653589795]
```

## See Also

[`BinomialPointProcess`](../a-d/BinomialPointProcess.md) fixes the count instead of the intensity.
