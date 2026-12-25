# solveBVP

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/ode.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/ode.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
solveBVP(f: (t: f64, y: number[]) => number[], bc: (y0: number[], yf: number[]) => number[], meshInput: ScientificVector, y0GuessInput?: ScientificVector): ODESolution
```

**See Also:** [`eventDetection`](../e-1/eventDetection.md) · [`odeAdaptiveStep`](../o/odeAdaptiveStep.md) · [`solveODESystem`](solveODESystem.md) · [`stiffODESolver`](stiffODESolver.md)
<!-- END GENERATED -->
