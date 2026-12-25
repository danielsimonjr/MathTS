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

Two-point boundary value problem by collocation from a mesh and an initial guess.

## Details

- `f` — Right-hand side `(t, y)`.
- `bc` — Boundary conditions `(y0, yf) => residuals`.
- `mesh` — Initial mesh points.
- `y0Guess` — Initial state guess.

## Examples

### Basic Examples

```ts
// solveBVP((t, y) => [y[1], -y[0]], (a, b) => [a[0], b[0] - 1], [0, 0.5, 1], [1, 0]) solves the BVP on the mesh.
```

## See Also

[`solveODESystem`](solveODESystem.md) handles initial values.
