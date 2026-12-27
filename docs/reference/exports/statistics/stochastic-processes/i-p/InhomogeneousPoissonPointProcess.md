# InhomogeneousPoissonPointProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
InhomogeneousPoissonPointProcess(muFn: (x: readonly number[]) => number, d?: number, maxIntensity?: number): InhomogeneousPoissonPointProcessSpec
```

**See Also:** [`BinomialPointProcess`](../a-d/BinomialPointProcess.md) · [`CauchyPointProcess`](../a-d/CauchyPointProcess.md) · [`DiggleGatesPointProcess`](../a-d/DiggleGatesPointProcess.md) · [`DiggleGrattonPointProcess`](../a-d/DiggleGrattonPointProcess.md) · [`EstimatedPointProcess`](../e-h/EstimatedPointProcess.md) · [`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md) · [`GibbsPointProcess`](../e-h/GibbsPointProcess.md) · [`HardcorePointProcess`](../e-h/HardcorePointProcess.md)
<!-- END GENERATED -->

Spec object of an inhomogeneous Poisson point process with a given intensity function.

## Details

- `InhomogeneousPoissonPointProcess(muFn, d?, maxIntensity?)` builds the process of dimension `d` (default `2`) whose mean measure is the integral of `muFn(x)` over the region; `muFn` must return finite non-negative values.
- The spec exposes `intensityFunction` and `intensity(x)`; `intensity()` without a point returns `NaN`.
- `ripleyK(r)` is `NaN` (the K function depends on the intensity over space, not just the point value).
- `maxIntensity` (a positive number) is the bound rejection-sampling inside `RandomFunction` needs; supply it when simulating.

## Examples

### Basic Examples

```ts
const p = InhomogeneousPoissonPointProcess((x) => x[0] * x[1]);
p.intensity([2, 3]); // => 6
p.ripleyK(0.1); // => NaN
```

## See Also

[`PoissonPointProcess`](PoissonPointProcess.md) is the constant-intensity case.
