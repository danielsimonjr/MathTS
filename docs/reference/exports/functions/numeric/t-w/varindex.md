# varindex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optim-problem/optim-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optim-problem/optim-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
varindex(problem: OptimizationProblem | EquationProblem): Record<string, number[]>
varindex(problem: OptimizationProblem | EquationProblem, name: string): number[]
varindex(problem: OptimizationProblem | EquationProblem, name?: string): number[] | Record<string, number[]>
```

**See Also:** [`evaluateOptimExpr`](../e/evaluateOptimExpr.md) · [`findiis`](../f-1/findiis.md) · [`findindex`](../f-1/findindex.md) · [`infeasibility`](../i/infeasibility.md) · [`issatisfied`](../i/issatisfied.md) · [`optimvalues`](../o/optimvalues.md) · [`prob2struct`](../p/prob2struct.md) · [`solveOptimProblem`](../s-2/solveOptimProblem.md)
<!-- END GENERATED -->

Column map of a problem's variables (MATLAB `varindex`).

## Details

- `varindex(problem)` returns, per variable name, the zero-based solver-form columns of its elements in row-major order; `varindex(problem, name)` returns that variable's columns.

## Examples

### Basic Examples

```ts
const x = optimvar('x', 2);
const y = optimvar('y');
const prob = optimproblem({ objective: x.sum().plus(y) });
varindex(prob); // => { x: [0, 1], y: [2] }
```

## See Also

[`prob2struct`](../p/prob2struct.md) compiles the form these columns index.
