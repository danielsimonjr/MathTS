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
