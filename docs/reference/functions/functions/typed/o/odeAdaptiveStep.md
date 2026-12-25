# odeAdaptiveStep

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/ode.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/ode.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
odeAdaptiveStep(f: (t: f64, y: number[]) => number[], y0Input: ScientificVector, t0: f64, h: f64, tol?: f64): { y: number[]; t: f64; h: f64; }
```

**See Also:** [`eventDetection`](../e-1/eventDetection.md) · [`solveBVP`](../s-2/solveBVP.md) · [`solveODESystem`](../s-2/solveODESystem.md) · [`stiffODESolver`](../s-2/stiffODESolver.md)
<!-- END GENERATED -->

One adaptive Runge-Kutta step of an ODE system.

## Details

- `f`, `y0`, `t0`, `h` — Right-hand side, state, time, and trial step.
- `tol` — Error tolerance of the embedded estimate.
- Returns `{ y, t, h }` with the accepted state and the next suggested step.

## Examples

### Basic Examples

```ts
odeAdaptiveStep((t, y) => [-y[0]], [1], 0, 0.1); // => { y: [0.9048374178125723], t: 0.1, h: 0.15027515225309784 }
```

## See Also

[`solveODESystem`](../s-2/solveODESystem.md) walks a whole interval.
