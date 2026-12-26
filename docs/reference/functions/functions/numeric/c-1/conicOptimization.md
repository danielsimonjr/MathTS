# conicOptimization

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mathprog/cone-programming.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mathprog/cone-programming.ts)

**Surfaces:** functions export

**Usage**

```ts
conicOptimization(c: ProgramVector, constraints: readonly ConicConstraint[], opts: ConicSolverOptions = {}): ConicOptimizationResult
```

**Aliases:** `ConicOptimization`

**See Also:** [`coneprog`](coneprog.md) · [`secondOrderConeOptimization`](../s-1/secondOrderConeOptimization.md) · [`secondordercone`](../s-1/secondordercone.md) · [`semidefiniteOptimization`](../s-1/semidefiniteOptimization.md)
<!-- END GENERATED -->

Linear objective over an intersection of named cones (Wolfram `ConicOptimization`).

## Details

- `conicOptimization(c, constraints)` minimizes `c . x` subject to every `a_j . x + b_j` lying in its cone; `constraints[i] = { a, b, cone }` names one of `'NonNegativeCone'`, `'ZeroCone'` (an equality), `'NormInfinityCone'`, `'NormOneCone'`, `'DualNonNegativeCone'`, `'SemidefiniteCone'`, `'ExponentialCone'` or the rotated quadratic `AffineCone(p)` in the Wolfram sense.
- The result `{ x, fun, dualMaximum, success, status, slack, dual, nit }` reports the minimizer, the primal and dual objectives, the per-constraint slack and dual, and the iteration count; an infeasible or unbounded run reports `success: false` in `status`.
- The cone list accepts several variables per entry, so one call mixes equality, quadratic and exponential regions.

## Examples

### Basic Examples

Minimize `x` subject to `x >= e`, encoded by the exponential cone `(x, 1, 1)`:

```ts
conicOptimization([1], [{ a: [[1], [0], [0]], b: [0, 1, 1], cone: 'ExponentialCone' }]).fun; // => 2.7182818284590446
```

### Possible Issues

A linear objective with no constraint that can bound it is unbounded:

```ts
conicOptimization([-1, -1], []).status; // => 'unbounded'
```

## See Also

[`coneprog`](coneprog.md) is the MATLAB-style quadratic-cone solver, [`secondordercone`](../s-1/secondordercone.md) its constraint builder, and [`convexOptimization`](convexOptimization.md) handles quadratic objectives.
