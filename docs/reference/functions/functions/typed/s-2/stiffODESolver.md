# stiffODESolver

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/ode.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/ode.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
stiffODESolver(f: (t: f64, y: number[]) => number[], arg1Input: ScientificVector, arg2Input: ScientificVector, options?: StiffODESolverOptions): ODESolution
```

**See Also:** [`eventDetection`](../e-1/eventDetection.md) · [`odeAdaptiveStep`](../o/odeAdaptiveStep.md) · [`solveBVP`](solveBVP.md) · [`solveODESystem`](solveODESystem.md)
<!-- END GENERATED -->

Integrate a stiff ODE system with an implicit solver.

## Details

- `f`, `y0`, `tspan` — As `solveODESystem`.
- `options` — Solver controls.

## Examples

### Basic Examples

```ts
// stiffODESystem((t, y) => [-1000*y[0]], [1], [0, 1], { method: 'bdf' }) tracks the fast decay stably.
```

## See Also

[`solveODESystem`](solveODESystem.md).
