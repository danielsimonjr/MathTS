# ode23t

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/trapezoidal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/trapezoidal.ts)

**Surfaces:** functions export

**Usage**

```ts
ode23t(fun: OdeRhs, tSpan: readonly number[], y0: number | readonly number[], options: Omit<SolveIvpOptions, 'method'> = {}): SolveIvpResult
```

**See Also:** [`ode23tb`](ode23tb.md)
<!-- END GENERATED -->

Trapezoidal-rule ODE solver for moderately stiff problems (MATLAB `ode23t`).

## Details

- `ode23t(fun, tSpan, y0, options?)` integrates with the implicit trapezoidal rule — second order, A-stable, and the method of choice when moderate stiffness meets an inexact Jacobian.
- The result is the common `SolveIvpResult`; `options.jac` supplies an analytic Jacobian and the shared option set applies.

## Examples

### Basic Examples

Coarse default tolerances on the exponential:

```ts
ode23t((t, y) => y, [0, 1], [1]).y.at(-1)[0]; // => 2.7257515257057023
```

## See Also

[`ode23tb`](ode23tb.md) damps the trapezoidal step (TR-BDF2) for stiffer systems, and [`ode15i`](ode15i.md) solves the fully implicit form.
