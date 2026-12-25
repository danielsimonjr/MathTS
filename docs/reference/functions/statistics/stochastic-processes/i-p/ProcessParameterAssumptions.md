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

- `ProcessParameterAssumptions(procOrKind)` accepts a process object or a process kind string and returns `{ kind, conditions, valid }`: `conditions` lists the required parameter constraints as strings and `valid` states whether the inspected object meets them (for a kind string it is `true`).

## Examples

### Basic Examples

```ts
ProcessParameterAssumptions(WhiteNoiseProcess());
// => { kind: 'WhiteNoiseProcess', conditions: ['sigma > 0', 'the distribution has mean 0 and a finite variance'], valid: true }
ProcessParameterAssumptions(ARMAProcess([0.5], [0.3], 1));
// => { kind: 'ARMAProcess', conditions: ['a, b are finite vectors', 'v > 0', 'c is finite'], valid: true }
```

## See Also

[`ProcessParameterQ`](ProcessParameterQ.md) is the bare validity test of the same rule set.
