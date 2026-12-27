# secondOrderConeOptimization

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mathprog/cone-programming.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mathprog/cone-programming.ts)

**Surfaces:** functions export

**Usage**

```ts
secondOrderConeOptimization(c: ProgramVector, norms: readonly NormConstraint[], equality?: AffineEquality, opts: ConicSolverOptions = {}): ConicOptimizationResult
```

**Aliases:** `SecondOrderConeOptimization`

**See Also:** [`coneprog`](../c-1/coneprog.md) · [`conicOptimization`](../c-1/conicOptimization.md) · [`secondordercone`](secondordercone.md) · [`semidefiniteOptimization`](semidefiniteOptimization.md)
<!-- END GENERATED -->

Second-order cone optimization (Wolfram `SecondOrderConeOptimization`).

## Details

- `secondOrderConeOptimization(c, norms, equality?, opts?)` minimizes `c . x` under the norm constraints `‖a_j . x + b_j‖ <= alpha_j . x + beta_j` — one `{ a, b, alpha, beta }` record each — and the optional equality.
- The result carries the minimizer `x`, the objective `fun`, the per-constraint `slack` and `dual` lists, and the iteration count; the solver is the shared cone interior-point engine.

## Examples

### Basic Examples

Minimize `-x0 - x1` inside the unit disk:

```ts
const r = secondOrderConeOptimization(
  [-1, -1],
  [
    {
      a: [
        [1, 0],
        [0, 1],
      ],
      b: [0, 0],
      alpha: [0, 0],
      beta: 1,
    },
  ]
);
r.x; // => [0.707106781186546, 0.707106781186546]
r.fun; // => -1.414213562373092
```

## See Also

[`secondordercone`](secondordercone.md) is the MATLAB-style constraint builder, and [`conicOptimization`](../c-1/conicOptimization.md) names the cones instead.
