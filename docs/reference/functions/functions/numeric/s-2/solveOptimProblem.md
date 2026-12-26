# solveOptimProblem

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optim-problem/optim-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optim-problem/optim-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
solveOptimProblem(problem: OptimizationProblem | EquationProblem, x0?: OptimPoint | OptimizationValues, options: OptimSolveOptions = {}): OptimSolution
```

**See Also:** [`evaluateOptimExpr`](../e/evaluateOptimExpr.md) · [`findiis`](../f-1/findiis.md) · [`findindex`](../f-1/findindex.md) · [`infeasibility`](../i/infeasibility.md) · [`issatisfied`](../i/issatisfied.md) · [`optimvalues`](../o/optimvalues.md) · [`prob2struct`](../p/prob2struct.md) · [`solvers`](solvers.md)
<!-- END GENERATED -->

Solve a problem object (MATLAB `solve`).

## Details

- `solveOptimProblem(problem, x0?, options?)` dispatches the problem to its default solver — a quadratic program to `quadprog`, a plain linear one to `linprog`, expressions with nonlinear structure to the Newton stack — and returns the solution object whose `sol` maps the variable names to values.
- A `OptimizationValues` batch rides in as the start population of `optimvalues`; equation problems take one start point.

## Examples

### Basic Examples

A quadratic from a random start:

```ts
solveOptimProblem(optimproblem({ objective: optimvar('x').power(2) }), { x: 5 }).sol; // => { x: 0 }
```

## See Also

[`optimproblem`](../o/optimproblem.md) and [`eqnproblem`](../e/eqnproblem.md) build the problems, [`prob2struct`](../p/prob2struct.md) compiles them, and [`solvers`](solvers.md) reads the valid set.
