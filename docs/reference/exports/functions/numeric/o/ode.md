# ode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/ode-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/ode-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
ode(spec: OdeObjectOptions): MatlabOdeProblem
ode(fun: OdeRhs, jac?: OdeJacobianFn): ScipyOdeIntegrator
ode(specOrFun: OdeObjectOptions | OdeRhs, jac?: OdeJacobianFn): MatlabOdeProblem | ScipyOdeIntegrator
```

**See Also:** [`complexOde`](../c-1/complexOde.md)
<!-- END GENERATED -->

Stateful ODE integrator in the SciPy style, or a MATLAB ODE problem builder.

## Details

- `ode(fun, jac?)` builds a stateful integrator with the SciPy object API: `setIntegrator(name, params)` picks the method and tolerances, `setInitialValue(y0, t0)` seeds the state, and `integrate(t1)` advances, returning the state; `setFParams` and `setSolOut` carry extras.
- `ode({ ...spec })` with an options object instead builds a MATLAB `ode` problem structure for the object-form solvers.
- The integrator reports its `t` and `y` as properties; a second argument `jac` supplies an analytic Jacobian for the implicit methods.

## Examples

### Basic Examples

Integrate `y′ = y` from `y(0) = 1` to time `1`.

```ts
const solver = ode((t, y) => y).setInitialValue([1], 0);
const final = solver.integrate(1);
final.map((v) => +v.toFixed(6)); // => [2.718282]
```

## See Also

[`complexOde`](../c-1/complexOde.md) wraps the same object API for complex states, and [`solveIvp`](../s-2/solveIvp.md) runs a whole interval in one call.
