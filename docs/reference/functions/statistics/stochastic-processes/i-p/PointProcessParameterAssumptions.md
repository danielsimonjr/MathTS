# PointProcessParameterAssumptions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
PointProcessParameterAssumptions(procOrKind: SpatialPointProcess | SpatialPointProcess['kind']): PointProcessParameterAssumptionsResult
```

**See Also:** [`BinomialPointProcess`](../a-d/BinomialPointProcess.md) · [`CauchyPointProcess`](../a-d/CauchyPointProcess.md) · [`DiggleGatesPointProcess`](../a-d/DiggleGatesPointProcess.md) · [`DiggleGrattonPointProcess`](../a-d/DiggleGrattonPointProcess.md) · [`EstimatedPointProcess`](../e-h/EstimatedPointProcess.md) · [`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md) · [`GibbsPointProcess`](../e-h/GibbsPointProcess.md) · [`HardcorePointProcess`](../e-h/HardcorePointProcess.md)
<!-- END GENERATED -->

Lists the parameter conditions of a point-process kind.

## Details

- `PointProcessParameterAssumptions(procOrKind)` accepts a point-process spec or its kind name and returns `{ kind, conditions, valid }`: `conditions` lists the required parameter constraints as strings and `valid` states whether the inspected object meets them (`true` for a kind string).

## Examples

### Basic Examples

```ts
PointProcessParameterAssumptions(PoissonPointProcess(1));
// => { kind: 'PoissonPointProcess', conditions: ['mu > 0', 'd is a positive integer'], valid: true }
```

## See Also

[`PointProcessParameterQ`](PointProcessParameterQ.md) is the bare validity test of the same rules.
