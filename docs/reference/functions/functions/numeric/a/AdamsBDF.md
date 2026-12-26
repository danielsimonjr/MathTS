# AdamsBDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/lsoda.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/lsoda.ts)

**Surfaces:** functions export

**Usage**

```ts
AdamsBDF(y0: number | readonly number[], t0: number, t1: number, npoints: number, D: OdeRhs, options: { rtol?: number; atol?: number | number[]; tol?: number; maxIter?: number; jac?: SolveIvpOptions['jac']; } = {}): MathcadOdeResult
```

**See Also:** [`lsoda`](../l-1/lsoda.md) · [`odeint`](../o/odeint.md)
<!-- END GENERATED -->

Variable-order BDF/LSODA ODE solver with automatic stiffness switching (Mathcad `AdamsBDF`).

## Details

- `AdamsBDF(y0, t0, t1, npoints, D)` integrates `dy/dt = D(t, y)` from `t0` to `t1` and returns the same `{ t, y, table, sol }` result shape as [`Adams`](Adams.md), sampled on `npoints + 1` equally spaced points.
- The engine is the LSODA stiffness switcher: an Adams multistep method while the problem stays non-stiff, a backward-differentiation-formula (BDF) method once it turns stiff. The order follows the method in force at each step.
- `options.jac` supplies an analytic Jacobian `J(t, y)` used by the implicit method; `options.rtol` (default `1e-7`), `options.atol` (default `1e-10`), `options.tol` and `options.maxIter` tune the run.
- `D` must be `(t, y) => dy/dt`, and `npoints` must be a positive integer.

## Examples

### Basic Examples

```ts
const r = AdamsBDF(1, 0, 1, 4, (t, y) => y);
r.t; // => [0, 0.25, 0.5, 0.75, 1]
r.table[2]; // => [0.5, 1.6487211727109705]
```

### Properties and Relations

A fast-decay problem integrates on the BDF branch, where the decaying state stays small:

```ts
const r = AdamsBDF(1, 0, 1, 4, (t, y) => -1000 * y);
r.table[2]; // => [0.5, -2.1355159072108493e-16]
```

## See Also

[`Adams`](Adams.md) is the non-stiff counterpart with the same argument order, [`lsoda`](../l-1/lsoda.md) is the same engine in the SciPy-style form, and [`ode113`](../o/ode113.md) runs the pure Adams method.
