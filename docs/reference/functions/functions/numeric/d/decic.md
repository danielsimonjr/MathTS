# decic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/implicit-dae.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/implicit-dae.ts)

**Surfaces:** functions export

**Usage**

```ts
decic(odefun: (t: number, y: number[], yp: number[]) => number[] | number, t0: number, y0: number | readonly number[], fixedY0: readonly (number | boolean)[], yp0: number | readonly number[], fixedYp0: readonly (number | boolean)[], options?: DecicOptions): DecicResult
```

**See Also:** [`ode15i`](../o/ode15i.md)
<!-- END GENERATED -->

Consistent initial conditions of a fully implicit DAE (MATLAB `decic`).

## Details

- `decic(odefun, t0, y0, fixedY0, yp0, fixedYp0)` solves the implicit residual `F(t0, y0, yp0) = 0` for the free components — those flagged `0` in `fixedY0` and `fixedYp0` — with damped Gauss-Newton or SVD steps, holding the fixed ones in place.
- The result `{ y0, yp0, residualNorm, converged, iterations }` reports the consistent state and derivative; at most `n` components of the `2n` may be fixed.
- `options.rtol` (default `1e-6`), `atol` (default `1e-9`), `maxIter` (default `50`) and an analytic `options.jac` tune the Newton loop.

## Examples

### Basic Examples

Fix `y(0) = 0` and solve for the rest of `y' = -y`'s implicit form:

```ts
const c = decic((t, y, yp) => [yp[0] + y[0]], 0, [0], [1], [1], [0]);
c.y0; // => [0]
c.yp0; // => [0]
c.converged; // => true
```

### Properties and Relations

An oscillator residual with several free components:

```ts
decic((t, y, yp) => [yp[0] + y[1], yp[1] - y[0]], 0, [0, 1], [1, 0], [0, 0], [0, 0]).y0; // => [0, 0.5]
```

## See Also

[`ode15i`](../o/ode15i.md) integrates the implicit DAE this prepares, and [`solveOptimProblem`](../s-2/solveOptimProblem.md) solves the Newton system differently.
