# evaluateOptimExpr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optim-problem/optim-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optim-problem/optim-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
evaluateOptimExpr(target: OptimizationExpression, point: OptimPoint): NestedNumbers
evaluateOptimExpr(target: OptimizationProblem | EquationProblem, point: OptimPoint): OptimizationValue
evaluateOptimExpr(target: OptimizationExpression | OptimizationProblem | EquationProblem, point: OptimPoint): NestedNumbers | OptimizationValue
```

**See Also:** [`findiis`](../f-1/findiis.md) · [`findindex`](../f-1/findindex.md) · [`infeasibility`](../i/infeasibility.md) · [`issatisfied`](../i/issatisfied.md) · [`optimvalues`](../o/optimvalues.md) · [`prob2struct`](../p/prob2struct.md) · [`solveOptimProblem`](../s-2/solveOptimProblem.md) · [`solvers`](../s-2/solvers.md)
<!-- END GENERATED -->

Numeric value of an optimization expression or problem at a point.

## Details

- `evaluateOptimExpr(expr, point)` evaluates an expression tree built from `optimvar` variables — a sum, a weighted sum, a norm — at the point keyed by variable name, returning a number or nested arrays.
- Given a problem instead of an expression, the call returns the `OptimizationValue` of its objective and constraints.
- The name avoids `evaluate` of the expression parser, which owns that word.

## Examples

### Basic Examples

```ts
evaluateOptimExpr(optimvar('x', 2).sum(), { x: [1, 2] }); // => 3
```

## See Also

[`optimvar`](../o/optimvar.md) declares the variables, [`optimproblem`](../o/optimproblem.md) assembles problems, and [`solveOptimProblem`](../s-2/solveOptimProblem.md) solves them.
