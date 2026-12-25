# odeDelay

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/specs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/specs.ts)

**Surfaces:** functions export

**Usage**

```ts
odeDelay(spec: number | number[] | ((t: number, y: number[]) => number[]) | OdeDelaySpec): OdeDelaySpec
```

**See Also:** [`evaluationMonitor`](../e/evaluationMonitor.md) · [`odeEvent`](odeEvent.md) · [`odeJacobian`](odeJacobian.md) · [`odeMassMatrix`](odeMassMatrix.md)
<!-- END GENERATED -->

Normalize an ODE delay spec (MATLAB `odeDelay`).

## Details

- `odeDelay(spec)` normalizes the delay description for the DDE solvers: a constant lags array, a state-dependent delay function `(t, y) => number[]`, or the full spec with a `type` — `'state-dependent'`, `'neutral'` or `'distributed'` — with `distributedBounds` and a `kernel` for the distributed form.
- A distributed spec needs `0 <= tauMin < tauMax` with finite bounds, or the call throws.

## Examples

### Basic Examples

A state-dependent lag normalizes with its type:

```ts
odeDelay((t, y) => [t - 1]).type; // => 'state-dependent'
```

## See Also

[`ddesd`](../d/ddesd.md) consumes the spec, and its distributed form carries the quadrature kernel.
