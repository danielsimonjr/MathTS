# solvers

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optim-problem/optim-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optim-problem/optim-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
solvers(problem: OptimizationProblem | EquationProblem): { default: OptimSolverName; valid: OptimSolverName[]; }
```

**See Also:** [`evaluateOptimExpr`](../e/evaluateOptimExpr.md) · [`findiis`](../f-1/findiis.md) · [`findindex`](../f-1/findindex.md) · [`infeasibility`](../i/infeasibility.md) · [`issatisfied`](../i/issatisfied.md) · [`optimvalues`](../o/optimvalues.md) · [`prob2struct`](../p/prob2struct.md) · [`solveOptimProblem`](solveOptimProblem.md)
<!-- END GENERATED -->

Solver names a problem accepts (MATLAB `solvers`).

## Details

- `solvers(problem)` returns `{ default, valid }` — the default solver tag (`'quadprog'` for a smooth quadratic program, `'linprog'` for a plain linear one) with the list of every solver the problem's structure accepts, default first.

## Examples

### Basic Examples

```ts
solvers(optimproblem({ objective: optimvar('x').power(2) })).default; // => 'quadprog'
```

## See Also

[`solveOptimProblem`](solveOptimProblem.md) dispatches to the default, and [`prob2struct`](../p/prob2struct.md) compiles for a chosen solver.
