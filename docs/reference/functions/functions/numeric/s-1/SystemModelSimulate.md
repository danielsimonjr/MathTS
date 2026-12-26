# SystemModelSimulate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode/system-model-simulate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode/system-model-simulate.ts)

**Surfaces:** functions export

**Usage**

```ts
SystemModelSimulate(model: SystemModelInput, tspanInput: number | ScientificVector, options: SystemModelSimulateOptions = {}): SystemModelSimulationResult
```

<!-- END GENERATED -->

Simulate a system model (Wolfram `SystemModelSimulate`).

## Details

- `SystemModelSimulate(model, tspan?, options?)` integrates the model descriptor — the general nonlinear ODE `{ rhs, x0, output?, jac?, parameters?, method? }` — over `[0, tmax]` or the explicit span with `RK45`, `Rosenbrock`, `RODAS`, `BDF`, `Radau`, `Stiffb` or `Stiffr`.
- The result carries the time grid, the trajectory `y` and the outputs; `options.method` and the solver tolerances tune the run.

## Examples

### Basic Examples

A first-order decay over unit time, ending near `1/e`:

```ts
const r = SystemModelSimulate({ rhs: (t, x) => [-x[0]], x0: [1] }, [0, 1]);
r.y.at(-1)[0]; // => 0.36787944196067457
```

## See Also

[`solveIvp`](../s-2/solveIvp.md) runs the bare system, and [`WorkingPrecision`](../t-w/WorkingPrecision.md)-style options carry the tolerances.
