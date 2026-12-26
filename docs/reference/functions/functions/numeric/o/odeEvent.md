# odeEvent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/specs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/specs.ts)

**Surfaces:** functions export

**Usage**

```ts
odeEvent(specOrFn: OdeEventOptions | ((t: number, y: number[]) => number), opts?: Omit<OdeEventOptions, 'EventFcn' | 'event'>): OdeEventSpec
```

**See Also:** [`evaluationMonitor`](../e/evaluationMonitor.md) · [`odeDelay`](odeDelay.md) · [`odeJacobian`](odeJacobian.md) · [`odeMassMatrix`](odeMassMatrix.md)
<!-- END GENERATED -->

Build a zero-crossing event for an initial value solver.

## Details

- Pass `odeEvent(fn, options)` to the solver’s `events` option. The function `fn(t, y)` returns a scalar that changes sign at the desired event.
- `direction` selects rising crossings (`1`), falling crossings (`-1`), or both (`0`, the default). The object form also accepts `EventFcn`, `Direction`, `Response` and `CallbackFcn`.
- The default response is `'proceed'`. A response of `'stop'` marks the event as terminal.

## Examples

### Basic Examples

```ts
const crossing = odeEvent((t, y) => y[0] - 2);
crossing.event(0, [2]); // => 0
crossing.direction; // => 0
crossing.terminal; // => false
crossing.response; // => 'proceed'
```

### Options

Stop when a falling object reaches the ground.

```ts
const ground = odeEvent((t, y) => y[0], { direction: -1, response: 'stop' });
ground.direction; // => -1
ground.terminal; // => true
```

## See Also

[`solveIvp`](../s-2/solveIvp.md), [`dop853`](../d/dop853.md) and the other solvers take the spec in `options.events`, and [`deval`](../d/deval.md) locates where crossings land.
