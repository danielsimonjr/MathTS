# NeymanScottPointProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
NeymanScottPointProcess(mu: number, lambda: number, clusterDist: DistLike, d?: number): NeymanScottPointProcessSpec
```

**See Also:** [`BinomialPointProcess`](../a-d/BinomialPointProcess.md) · [`CauchyPointProcess`](../a-d/CauchyPointProcess.md) · [`DiggleGatesPointProcess`](../a-d/DiggleGatesPointProcess.md) · [`DiggleGrattonPointProcess`](../a-d/DiggleGrattonPointProcess.md) · [`EstimatedPointProcess`](../e-h/EstimatedPointProcess.md) · [`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md) · [`GibbsPointProcess`](../e-h/GibbsPointProcess.md) · [`HardcorePointProcess`](../e-h/HardcorePointProcess.md)
<!-- END GENERATED -->

Spec object of a general Neyman-Scott cluster point process.

## Details

- `NeymanScottPointProcess(mu, lambda, clusterDist, d?)` builds the process with parent density `mu`, Poisson(`lambda`) offspring per parent, and offspring displaced isotropically at the distance drawn from the radial distribution `clusterDist` (a distribution object; dimension `d`, default `2`).
- The spec exposes `intensity()` (`mu * lambda`), `clusterDistribution`, and a closed-form ripley K.
- `Matern`, `Thomas` and `Cauchy` are the standard displacement choices; their parameterizations are narrower versions of this constructor.

## Examples

### Basic Examples

```ts
const p = NeymanScottPointProcess(1, 4, exponentialDist(0.2));
p.intensity(); // => 4
```

## See Also

[`MaternPointProcess`](MaternPointProcess.md), [`ThomasPointProcess`](../t-w/ThomasPointProcess.md) and [`CauchyPointProcess`](../a-d/CauchyPointProcess.md) fix the displacement law.
