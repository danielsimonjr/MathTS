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

Integrate a stiff system of ODEs with an L-stable Rosenbrock method.

## Details

- `stiffODESolver(f, [t0, t1], y0)` integrates `y′ = f(t, y)` from the finite initial vector `y0`. The state `y[i]` corresponds to time `t[i]`.
- When the state and time span both contain two numbers, the first pair is the time span by default. Use `{ legacyArgumentOrder: true }` for `(f, y0, tspan)`.

## Examples

### Basic Examples

```ts
const fast = stiffODESolver((t, y) => [-1000 * y[0]], [0, 1], [1]);
fast.t.at(-1); // => 1
Math.abs(fast.y.at(-1)[0]) < 1e-8; // => true
```

### Options

Use the older argument order for a pair of decay rates.

```ts
const modes = stiffODESolver((t, y) => [-y[0], -1000 * y[1]], [1, 1], [0, 1], {
  legacyArgumentOrder: true,
});
modes.y[0]; // => [1, 1]
Math.abs(modes.y.at(-1)[0] - Math.exp(-1)) < 1e-5; // => true
```

## See Also

[`solveODESystem`](solveODESystem.md).
