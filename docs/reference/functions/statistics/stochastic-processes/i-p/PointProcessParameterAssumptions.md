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

- `PointProcessParameterAssumptions(process)` returns the process `kind`, a list of `conditions`, a `check(params)` function for testing candidate parameters and a `valid` flag for the supplied object.
- Passing a kind name alone omits the `valid` flag because there is no object to inspect. An unknown kind raises a `TypeError`.

## Examples

### Basic Examples

```ts
const rule = PointProcessParameterAssumptions(PoissonPointProcess(1));
rule.valid; // => true
rule.conditions; // => ['mu > 0', 'd is a positive integer']
```

### Applications

Check an intensity and dimension before constructing a process. The intensity must be strictly positive.

```ts
const rule = PointProcessParameterAssumptions('PoissonPointProcess');
rule.check({ mu: 2, d: 3 }); // => true
rule.check({ mu: 0, d: 3 }); // => false
```

## See Also

[`PointProcessParameterQ`](PointProcessParameterQ.md) is the bare validity test of the same rules.
