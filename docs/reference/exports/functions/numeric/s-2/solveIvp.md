# solveIvp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/solve-ivp.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/solve-ivp.ts)

**Surfaces:** functions export

**Usage**

```ts
solveIvp(fun: OdeRhs | VectorizedOdeRhs, tSpan: readonly number[], y0: number | readonly number[], options: SolveIvpOptions = {}): SolveIvpResult
```

**See Also:** [`odesolve`](../o/odesolve.md) · [`odextend`](../o/odextend.md)
<!-- END GENERATED -->

General IVP solver with method dispatch (SciPy `solve_ivp`).

## Details

- `solveIvp(fun, tSpan, y0, options?)` integrates an explicit or mass-matrix system with a chosen method — `RK45`, `DOP853`, `LSODA`, `BDF`, `Radau`, trapezoid and Adams variants — returning the unified `{ t, y, sol, stats, ... }` result; `options.method`, tolerances, events, dense output, Jacobian and mass matrix complete the family surface.
- The dense interpolant `sol` reads through `deval`; `odesolve` wraps the same engine in the Mathcad form.

## Examples

### Basic Examples

Integrate and read the dense value:

```ts
solveIvp((t, y) => y, [0, 1], [1]).y.at(-1)[0]; // => 2.7183269995016897
```

## See Also

[`dop853`](../d/dop853.md), [`ode113`](../o/ode113.md), [`lsoda`](../l-1/lsoda.md) are the fixed-method entries, and [`odeint`](../o/odeint.md) maps SciPy's LSODA form.
