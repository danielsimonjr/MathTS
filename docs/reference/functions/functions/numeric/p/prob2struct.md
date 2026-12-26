# prob2struct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optim-problem/optim-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optim-problem/optim-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
prob2struct(problem: OptimizationProblem | EquationProblem, x0?: OptimPoint, options: { solver?: OptimSolverName } = {}): OptimProgramStructure
```

**See Also:** [`evaluateOptimExpr`](../e/evaluateOptimExpr.md) · [`findiis`](../f-1/findiis.md) · [`findindex`](../f-1/findindex.md) · [`infeasibility`](../i/infeasibility.md) · [`issatisfied`](../i/issatisfied.md) · [`optimvalues`](../o/optimvalues.md) · [`solveOptimProblem`](../s-2/solveOptimProblem.md) · [`solvers`](../s-2/solvers.md)
<!-- END GENERATED -->

Compile a problem into matrices and functions (MATLAB `prob2struct`).

## Details

- `prob2struct(problem, x0?, options?)` lowers the problem — expressions gathered from `optimvar` cells — to the solver form: the objective vector `f` (or Hessian `H` for quadratics), the inequality and equality blocks `Aineq`/`bineq`, `Aeq`/`beq`, the bounds, and the target `solver` name; a maximization negates first.
- Columns follow `varindex`, so the compiled rows map back to variables deterministically.

## Examples

### Basic Examples

A bounded linear program compiles to `linprog`:

```ts
const x = optimvar('x', 2, { lowerBound: 0 });
const s = prob2struct(optimproblem({ objective: x.dot([1, 2]), constraints: x.sum().ge(1) }));
s.solver; // => 'linprog'
```

## See Also

[`findiis`](../f-1/findiis.md) reads the compiled rows, and [`solveOptimProblem`](../s-2/solveOptimProblem.md) solves the uncompiled form.
