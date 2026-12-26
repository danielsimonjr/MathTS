# ode23tb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/trapezoidal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/trapezoidal.ts)

**Surfaces:** functions export

**Usage**

```ts
ode23tb(fun: OdeRhs, tSpan: readonly number[], y0: number | readonly number[], options: Omit<SolveIvpOptions, 'method'> = {}): SolveIvpResult
```

**See Also:** [`ode23t`](ode23t.md)
<!-- END GENERATED -->

TR-BDF2 stiff ODE solver (MATLAB `ode23tb`).

## Details

- `ode23tb(fun, tSpan, y0, options?)` applies a trapezoidal step followed by a BDF2 correction — the TR-BDF2 pair, second order and L-stable, robust on stiff systems without a heavy Jacobian factorization.
- The result is the common `SolveIvpResult`; `options.jac` and the shared option set apply.
- Diffusion and circuit problems are its natural territory; the error estimator drives the step size.

## Examples

### Basic Examples

```ts
ode23tb((t, y) => y, [0, 1], [1]).y.at(-1)[0]; // => 2.724432490292419
```

## See Also

[`ode23t`](ode23t.md) is the undamped trapezoidal form, and [`ode15i`](ode15i.md) solves the fully implicit DAE.
