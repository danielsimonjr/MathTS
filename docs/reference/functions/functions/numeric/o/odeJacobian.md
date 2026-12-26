# odeJacobian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/specs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/specs.ts)

**Surfaces:** functions export

**Usage**

```ts
odeJacobian(specOrJac: OdeJacobianOptions | OdeJacobianFn | number[][], opts?: Omit<OdeJacobianOptions, 'Jacobian' | 'jacobian'>): OdeJacobianSpec
```

**See Also:** [`evaluationMonitor`](../e/evaluationMonitor.md) · [`odeDelay`](odeDelay.md) · [`odeEvent`](odeEvent.md) · [`odeMassMatrix`](odeMassMatrix.md)
<!-- END GENERATED -->

Normalize an ODE Jacobian spec (MATLAB `odeJacobian`).

## Details

- `odeJacobian(specOrJac, opts?)` normalizes the Jacobian input for the implicit solvers: an analytic `(t, y) => n x n` matrix, a constant matrix, or a sparsity pattern driving graph-colored finite differencing, plus a `vectorized` flag.
- The normalized spec rides on `options.jac` in `solveIvp` and the family.

## Examples

### Basic Examples

A constant identity Jacobian marks itself non-vectorized:

```ts
odeJacobian((t, y) => [
  [1, 0],
  [0, 1],
]).vectorized; // => false
```

## See Also

[`odeMassMatrix`](odeMassMatrix.md) is the mass-matrix twin, and [`ode15i`](ode15i.md)/`BDF` solvers consume the result.
