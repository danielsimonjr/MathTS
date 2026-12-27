# issatisfied

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optim-problem/optim-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optim-problem/optim-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
issatisfied(target: OptimizationConstraint, point: OptimPoint, tolerance?: number): Nested<boolean>
issatisfied(target: OptimizationProblem | EquationProblem, point: OptimPoint, tolerance?: number): SatisfactionReport
issatisfied(target: OptimizationConstraint | OptimizationProblem | EquationProblem, point: OptimPoint, tolerance = 1e-6): Nested<boolean> | SatisfactionReport
```

**See Also:** [`evaluateOptimExpr`](../e/evaluateOptimExpr.md) · [`findiis`](../f-1/findiis.md) · [`findindex`](../f-1/findindex.md) · [`infeasibility`](infeasibility.md) · [`optimvalues`](../o/optimvalues.md) · [`prob2struct`](../p/prob2struct.md) · [`solveOptimProblem`](../s-2/solveOptimProblem.md) · [`solvers`](../s-2/solvers.md)
<!-- END GENERATED -->

Whether a point meets constraints (MATLAB `issatisfied`).

## Details

- `issatisfied(target, point, tolerance?)` reduces the violations of a constraint array to booleans under the tolerance (default `1e-6`), one entry per entry of the array.
- Given a problem instead, the check spans its constraints and bounds, and the answer is a satisfaction report object.
- Pairs with `infeasibility`, which reports how far the point is out.

## Examples

### Basic Examples

```ts
const x = optimvar('x', 2);
issatisfied(x.le(1), { x: [0, 3] }); // => [true, false]
```

## See Also

[`infeasibility`](infeasibility.md) measures the same violations numerically.
