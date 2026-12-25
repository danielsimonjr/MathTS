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
