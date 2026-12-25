# ProcessParameterQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/simulation-estimation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/simulation-estimation.ts)

**Surfaces:** functions export

**Usage**

```ts
ProcessParameterQ(proc: unknown): boolean
```

**See Also:** [`EstimatedProcess`](../e-h/EstimatedProcess.md) · [`FindProcessParameters`](../e-h/FindProcessParameters.md) · [`KalmanFilter`](KalmanFilter.md) · [`ProcessParameterAssumptions`](ProcessParameterAssumptions.md) · [`RandomFunction`](../q-s/RandomFunction.md)
<!-- END GENERATED -->

Tests whether a value is a valid stochastic process spec.

## Details

- `ProcessParameterQ(proc)` returns `true` exactly when `proc` is a frozen stochastic-process object whose parameters satisfy the assumption set that [`ProcessParameterAssumptions`](ProcessParameterAssumptions.md) lists for its kind; anything else is `false`, and the function never throws.

## Examples

### Basic Examples

```ts
ProcessParameterQ(WhiteNoiseProcess()); // => true
ProcessParameterQ('not-a-process'); // => false
```

## See Also

[`ProcessParameterAssumptions`](ProcessParameterAssumptions.md) returns the rule set itself.
