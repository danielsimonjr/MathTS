# BinomialPointProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
BinomialPointProcess(n: number, region: SpatialRegion): BinomialPointProcessSpec
```

**See Also:** [`CauchyPointProcess`](CauchyPointProcess.md) · [`DiggleGatesPointProcess`](DiggleGatesPointProcess.md) · [`DiggleGrattonPointProcess`](DiggleGrattonPointProcess.md) · [`EstimatedPointProcess`](../e-h/EstimatedPointProcess.md) · [`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md) · [`GibbsPointProcess`](../e-h/GibbsPointProcess.md) · [`HardcorePointProcess`](../e-h/HardcorePointProcess.md) · [`InhomogeneousPoissonPointProcess`](../i-p/InhomogeneousPoissonPointProcess.md)
<!-- END GENERATED -->

Spec object of a binomial point process: `n` uniform points in a region.

## Details

- `BinomialPointProcess(n, region)` holds exactly `n` (a non-negative integer) points, each independently uniform in the box region `region` (a pair of `[lo, hi]` bounds per axis).
- The spec exposes `region`, `n`, `intensity(x)` (`n / volume` inside the region) and `ripleyK(r)`, the Poisson-like `v_d r^d`.
- `RandomFunction` on this process samples the `n` points; `n = 0` yields an empty configuration.

## Examples

### Basic Examples

```ts
const p = BinomialPointProcess(20, [
  [0, 1],
  [0, 1],
]);
[p.n, p.intensity()]; // => [20, 20]
```

## See Also

[`PoissonPointProcess`](../i-p/PoissonPointProcess.md) fixes the intensity instead of the count.
