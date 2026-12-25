# eventDetection

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/ode.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/ode.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
eventDetection(f: (t: f64, y: number[]) => number[], y0Input: ScientificVector, tspanInput: [f64, f64] | VectorMatrix, event: (t: f64, y: number[]) => f64): ODESolution & { eventTime?: f64; }
```

**See Also:** [`odeAdaptiveStep`](../o/odeAdaptiveStep.md) · [`solveBVP`](../s-2/solveBVP.md) · [`solveODESystem`](../s-2/solveODESystem.md) · [`stiffODESolver`](../s-2/stiffODESolver.md)
<!-- END GENERATED -->
