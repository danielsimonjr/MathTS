# ThomasPointProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
ThomasPointProcess(mu: number, lambda: number, sigma: number, d?: number): ThomasPointProcessSpec
```

**See Also:** [`BinomialPointProcess`](../a-d/BinomialPointProcess.md) · [`CauchyPointProcess`](../a-d/CauchyPointProcess.md) · [`DiggleGatesPointProcess`](../a-d/DiggleGatesPointProcess.md) · [`DiggleGrattonPointProcess`](../a-d/DiggleGrattonPointProcess.md) · [`EstimatedPointProcess`](../e-h/EstimatedPointProcess.md) · [`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md) · [`GibbsPointProcess`](../e-h/GibbsPointProcess.md) · [`HardcorePointProcess`](../e-h/HardcorePointProcess.md)
<!-- END GENERATED -->

Spec object of a Thomas (Gaussian) cluster point process.

## Details

- `ThomasPointProcess(mu, lambda, sigma, d?)` builds the Neyman-Scott process with parent density `mu`, Poisson(`lambda`) offspring per parent, and an isotropic Gaussian displacement of scale `sigma` in `R^d` (default `2`); all three parameters must be positive.
- The spec exposes `intensity()` (`mu * lambda`) and a closed-form ripley K.

## Examples

### Basic Examples

```ts
const p = ThomasPointProcess(1, 4, 0.2);
p.intensity(); // => 4
```

## See Also

[`MaternPointProcess`](../i-p/MaternPointProcess.md) displaces uniformly, and [`CauchyPointProcess`](../a-d/CauchyPointProcess.md) uses the heavy-tailed kernel.
