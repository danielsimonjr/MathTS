# StepMonitor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode/ode-options.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode/ode-options.ts)

**Surfaces:** functions export

**Usage**

```ts
StepMonitor(): StepMonitorRecorder
StepMonitor(callback: StepMonitorCallback): StepMonitorSpec
```

**See Also:** [`WorkingPrecision`](../t-w/WorkingPrecision.md)
<!-- END GENERATED -->

Step monitor handle for the ODE solvers (MATLAB `OutputFcn` analog).

## Details

- `StepMonitor(userFn?, optionName?)` packs a per-step callback `(t, y, info?) => void` into the option record the IVP solvers read in `options.evaluationMonitor`-style hooks; the handle tags `kind: 'StepMonitor'` so the solvers verify its type.
- The callback receives a snapshot of the state so later mutation cannot corrupt history.

## Examples

### Basic Examples

A handle is ready to pass into the option:

```ts
StepMonitor((t, y) => [y[0]], 0).kind; // => 'StepMonitor'
```

## See Also

[`evaluationMonitor`](../e/evaluationMonitor.md) is the recording variant, and the solver option sets name where the handle goes.
