# PointProcessParameterQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
PointProcessParameterQ(proc: unknown): boolean
```

**See Also:** [`BinomialPointProcess`](../a-d/BinomialPointProcess.md) · [`CauchyPointProcess`](../a-d/CauchyPointProcess.md) · [`DiggleGatesPointProcess`](../a-d/DiggleGatesPointProcess.md) · [`DiggleGrattonPointProcess`](../a-d/DiggleGrattonPointProcess.md) · [`EstimatedPointProcess`](../e-h/EstimatedPointProcess.md) · [`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md) · [`GibbsPointProcess`](../e-h/GibbsPointProcess.md) · [`HardcorePointProcess`](../e-h/HardcorePointProcess.md)
<!-- END GENERATED -->

Tests whether a value is a valid spatial point-process spec.

## Details

- `PointProcessParameterQ(proc)` returns `true` exactly when `proc` is a frozen point-process object whose parameters satisfy the assumption set of [`PointProcessParameterAssumptions`](PointProcessParameterAssumptions.md) for its kind; anything else is `false`, and the function never throws.

## Examples

### Basic Examples

```ts
PointProcessParameterQ(PoissonPointProcess(1)); // => true
PointProcessParameterQ('nope'); // => false
```

## See Also

[`ProcessParameterQ`](ProcessParameterQ.md) is the corresponding test for time processes.
