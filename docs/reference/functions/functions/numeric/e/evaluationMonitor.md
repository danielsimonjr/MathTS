# evaluationMonitor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/specs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/specs.ts)

**Surfaces:** functions export

**Usage**

```ts
evaluationMonitor(userCallback?: EvaluationMonitorFn): EvaluationMonitorHandle
```

**See Also:** [`odeDelay`](../o/odeDelay.md) · [`odeEvent`](../o/odeEvent.md) · [`odeJacobian`](../o/odeJacobian.md) · [`odeMassMatrix`](../o/odeMassMatrix.md)
<!-- END GENERATED -->

Recorder of ODE integration snapshots (Mathematica `EvaluationMonitor`).

## Details

- `evaluationMonitor(userCallback?)` builds a monitor handle whose `callback(t, y, info)` pushes one record `{ t, y, step, stage }` per evaluation and mirrors the call to the optional user callback.
- The handle carries `records` (append-only), `callback` (what the solvers receive as `options.evaluationMonitor`) and `clear()` to empty the list.
- Records snapshot the state array, so later mutation of a kept array cannot corrupt history.

## Examples

### Basic Examples

```ts
const m = evaluationMonitor();
m.callback(1, [2, 3], { step: 1, stage: 2 });
m.records[0]; // => { t: 1, y: [2, 3], step: 1, stage: 2 }
```

### Properties and Relations

`clear()` empties the record list:

```ts
const m = evaluationMonitor();
m.callback(0, [0], undefined);
m.clear();
m.records.length; // => 0
```

## See Also

[`dop853`](../d/dop853.md), [`ode113`](../o/ode113.md) and the other IVP solvers accept the handle's `callback` as `options.evaluationMonitor`.
