# CauchyPointProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
CauchyPointProcess(mu: number, lambda: number, b: number, d?: number): CauchyPointProcessSpec
```

**See Also:** [`BinomialPointProcess`](BinomialPointProcess.md) · [`DiggleGatesPointProcess`](DiggleGatesPointProcess.md) · [`DiggleGrattonPointProcess`](DiggleGrattonPointProcess.md) · [`EstimatedPointProcess`](../e-h/EstimatedPointProcess.md) · [`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md) · [`GibbsPointProcess`](../e-h/GibbsPointProcess.md) · [`HardcorePointProcess`](../e-h/HardcorePointProcess.md) · [`InhomogeneousPoissonPointProcess`](../i-p/InhomogeneousPoissonPointProcess.md)
<!-- END GENERATED -->

Spec object of a Cauchy cluster point process.

## Details

- `CauchyPointProcess(mu, lambda, b, d?)` builds the Neyman-Scott process with parent density `mu`, Poisson(`lambda`) offspring per parent, and an isotropic Cauchy displacement of scale `b` in `R^d` (default `d = 2`); all three parameters must be positive.
- The spec exposes `intensity()` (`mu * lambda`) and `ripleyK(r)`, whose closed form involves the dimension.
- The Cauchy tail is heavy, so simulation inside a region cannot enlarge it away; the implemented sampler is exact by the pair-keep trick of Mecke's formula.

## Examples

### Basic Examples

```ts
const p = CauchyPointProcess(1, 4, 0.2);
p.intensity(); // => 4
```

## See Also

[`NeymanScottPointProcess`](../i-p/NeymanScottPointProcess.md) takes any displacement law, and [`ThomasPointProcess`](../t-w/ThomasPointProcess.md) the Gaussian one.
