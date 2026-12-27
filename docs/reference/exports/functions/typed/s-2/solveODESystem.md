# solveODESystem

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/ode.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/ode.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
solveODESystem(f: (t: f64, y: number[]) => number[], y0Input: ScientificVector, tspanInput: [f64, f64] | VectorMatrix, opts?: { tol?: f64; maxSteps?: i32; dt?: f64; }): ODESolution
```

**See Also:** [`eventDetection`](../e-1/eventDetection.md) · [`odeAdaptiveStep`](../o/odeAdaptiveStep.md) · [`solveBVP`](solveBVP.md) · [`stiffODESolver`](stiffODESolver.md)
<!-- END GENERATED -->

Integrate a system of ODEs over a time span with adaptive step control.

## Details

- `f`, `y0`, `tspan` — Right-hand side, initial state, and interval.
- `options` — `{ tol, maxSteps, dt }`.
- The solution carries the time grid `t` and the state lines `y`.

## Examples

### Basic Examples

```ts
const sol = solveODESystem((t, y) => [-y[0]], [1], [0, 1]);
sol.y[sol.y.length - 1][0]; // => 0.36787953583713157
```

## See Also

[`odeAdaptiveStep`](../o/odeAdaptiveStep.md) takes one step, [`stiffODESolver`](stiffODESolver.md) handles stiff systems.
