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

Normalize an ODE event descriptor (MATLAB `odeEvent`).

## Details

- `odeEvent(specOrFn, opts?)` normalizes an event for the IVP solvers' `options.events`: a function `(t, y) => number` with the overrides `{ terminal, direction, response, callback }`, or the MATLAB options-object form `{ EventFcn, Direction, Response, CallbackFcn }`.
- The normalized spec fixes `terminal` (default `false`), the crossing `direction` (`0` both, `+1` rising, `-1` falling) and the `response` (`'proceed'`, `'halt'`, ...); a multi-output `EventFcn` yields an array of specs.

## Examples

### Basic Examples

A non-terminating both-directions crossing count:

```ts
odeEvent((t, y) => y[0] - 2, 'both');
// => { terminal: false, direction: 0, response: 'proceed' }
```

## See Also

[`solveIvp`](../s-2/solveIvp.md), [`dop853`](../d/dop853.md) and the other solvers take the spec in `options.events`, and [`deval`](../d/deval.md) locates where crossings land.
