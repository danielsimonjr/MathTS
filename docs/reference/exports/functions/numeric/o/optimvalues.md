# optimvalues

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optim-problem/optim-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optim-problem/optim-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
optimvalues(problem: OptimizationProblem | EquationProblem, points: readonly OptimPoint[]): OptimizationValues
```

**See Also:** [`evaluateOptimExpr`](../e/evaluateOptimExpr.md) · [`findiis`](../f-1/findiis.md) · [`findindex`](../f-1/findindex.md) · [`infeasibility`](../i/infeasibility.md) · [`issatisfied`](../i/issatisfied.md) · [`prob2struct`](../p/prob2struct.md) · [`solveOptimProblem`](../s-2/solveOptimProblem.md) · [`solvers`](../s-2/solvers.md)
<!-- END GENERATED -->

Evaluate a problem at a list of points (MATLAB `optimvalues`).

## Details

- `optimvalues(problem, points)` evaluates the objective and the constraint violations of every point — one entry per variable, named — and returns the evaluation list that `solveOptimProblem` accepts as a start population.
- Each entry reads its objective through `.at(i).objective` and the violations through `.at(i).infeasibility`.

## Examples

### Basic Examples

```ts
const x = optimvar('x');
const prob = optimproblem({ objective: x.power(2), constraints: x.ge(1) });
optimvalues(prob, [{ x: 0 }, { x: 2 }]).at(1).objective; // => 4
```

## See Also

[`infeasibility`](../i/infeasibility.md) reports the violations one point at a time, and [`evaluateOptimExpr`](../e/evaluateOptimExpr.md) evaluates expressions directly.
