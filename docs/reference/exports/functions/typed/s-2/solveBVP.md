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

Solve a two-point boundary value problem by shooting.

## Details

- For the system `y′ = f(t, y)`, supply a function `bc(a, b)` whose components vanish when the endpoint states `a` and `b` satisfy the boundary conditions.
- The length of `y0Guess` sets the state dimension. The default is `[0, 0]`. Supply one boundary residual per component.
- Only the first and last entries of `mesh` determine the integration interval. The solver chooses its own time grid.
- Newton iteration adjusts the initial state. Check the final boundary residuals because iteration can stop before convergence.

## Examples

### Basic Examples

Recover the initial slope of a straight line with `y(0) = 0` and `y(1) = 1`. The state contains the height and slope.

```ts
const line = solveBVP(
  (t, y) => [y[1], 0],
  (a, b) => [a[0], b[0] - 1],
  [0, 1]
);
Math.abs(line.y[0][1] - 1) < 1e-7; // => true
Math.abs(line.y.at(-1)[0] - 1) < 1e-7; // => true
```

## See Also

[`solveODESystem`](solveODESystem.md) handles initial values.
