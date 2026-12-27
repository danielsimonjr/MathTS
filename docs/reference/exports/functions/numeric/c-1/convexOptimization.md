# convexOptimization

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mathprog/convex-optimization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mathprog/convex-optimization.ts)

**Surfaces:** functions export

**Usage**

```ts
convexOptimization(f: SmoothInput, opts: ConvexOptimizationOptions): ConvexOptimizationResult
```

**Aliases:** `ConvexOptimization`

**See Also:** [`parametricConvexOptimization`](../p/parametricConvexOptimization.md) · [`robustConvexOptimization`](../r-1/robustConvexOptimization.md)
<!-- END GENERATED -->

Primal-dual interior-point solver for a convex program (Wolfram `ConvexOptimization`).

## Details

- `convexOptimization(f, opts)` minimizes a smooth convex objective — a function or `{ fun, grad, hess }` — subject to smooth convex constraints `g(x) <= 0` plus linear constraints and bounds, with Newton-based primal-dual interior-point steps.
- The converged iterates satisfy the KKT conditions to `tol`, which proves the reported minimum global when the functions are convex; a Hessian found non-convex at an iterate throws a `RangeError`.
- `opts.x0` is required unless a bound or linear constraint fixes the variable count; `opts.tol` and the linear constraint fields `A`, `b`, `Aeq`, `beq`, `lb`, `ub` tune and bound the run.

## Examples

### Basic Examples

Minimize `exp(x) + exp(-2x)`, whose minimizer sits at `x = ln(2)/3`:

```ts
convexOptimization((x) => Math.exp(x[0]) + Math.exp(-2 * x[0]), { x0: [0] }).x; // => [0.2310490601954782]
Math.log(2) / 3; // => 0.23104906018664842
```

## See Also

[`conicOptimization`](conicOptimization.md) handles cone regions, [`fmincon`](../f-2/fmincon.md) general smoothly constrained programs, and [`fminunc`](../f-2/fminunc.md) solves unconstrained problems.
