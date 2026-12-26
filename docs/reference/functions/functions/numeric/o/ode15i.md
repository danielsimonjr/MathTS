# ode15i

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/implicit-dae.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/implicit-dae.ts)

**Surfaces:** functions export

**Usage**

```ts
ode15i(odefun: (t: number, y: number[], yp: number[]) => number[] | number, tspan: readonly number[], y0: number | readonly number[], yp0: number | readonly number[], options: Ode15iOptions = {}): Ode15iResult
```

**See Also:** [`decic`](../d/decic.md)
<!-- END GENERATED -->

Fully implicit DAE solver (MATLAB `ode15i`).

## Details

- `ode15i(fun, tSpan, y0, yp0, options?)` integrates the fully implicit system `fun(t, y, yp) = 0` — no explicit `yp` on the left — with the variable-order BDF, suitable for index-1 DAEs once `decic` has made the initial pair consistent.
- The result is the common `SolveIvpResult`; `options.jac` (implicit Jacobian), tolerances and events follow the family.
- The initial `(y0, yp0)` must satisfy the residual to tolerance or the Newton start fails.

## Examples

### Basic Examples

The implicit form `yp - y = 0` reproduces the exponential at loose defaults:

```ts
ode15i((t, y, yp) => [yp[0] - y[0]], [0, 1], [1], [1]).y.at(-1)[0]; // => 2.7205966010881544
```

## See Also

[`decic`](../d/decic.md) makes the start consistent, and the [`ode15i`](ode15i.md) residual form also covers `Rosenbrock`-family options of the module.
