# ProcessParameterAssumptions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/simulation-estimation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/simulation-estimation.ts)

**Surfaces:** functions export

**Usage**

```ts
ProcessParameterAssumptions(procOrKind: StochasticProcessRef | AnyStochasticProcess['kind']): ProcessParameterAssumptionsResult
```

**See Also:** [`EstimatedProcess`](../e-h/EstimatedProcess.md) · [`FindProcessParameters`](../e-h/FindProcessParameters.md) · [`KalmanFilter`](KalmanFilter.md) · [`ProcessParameterQ`](ProcessParameterQ.md) · [`RandomFunction`](../q-s/RandomFunction.md)
<!-- END GENERATED -->

Lists the parameter conditions of a stochastic process kind.

## Details

- `ProcessParameterAssumptions(process)` returns the process `kind`, a list of `conditions`, a `check(params)` function for testing candidate parameters and a `valid` flag for the supplied object.
- Passing a kind name alone omits the `valid` flag because there is no object to inspect. An unknown kind raises a `TypeError`.

## Examples

### Basic Examples

```ts
const noise = ProcessParameterAssumptions(WhiteNoiseProcess());
noise.valid; // => true
noise.conditions; // => ['sigma > 0', 'the distribution has mean 0 and a finite variance']
```

### Applications

For an ARMA process, test the coefficient vectors and innovation variance before construction.

```ts
const rule = ProcessParameterAssumptions('ARMAProcess');
rule.conditions; // => ['a, b are finite vectors', 'v > 0', 'c is finite']
rule.check({ a: [0.5], b: [0.3], v: 1 }); // => true
rule.check({ a: [0.5], b: [0.3], v: 0 }); // => false
```

## See Also

[`ProcessParameterQ`](ProcessParameterQ.md) is the bare validity test of the same rule set.
