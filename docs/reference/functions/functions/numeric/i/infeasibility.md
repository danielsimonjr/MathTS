# infeasibility

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optim-problem/optim-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optim-problem/optim-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
infeasibility(constraint: OptimizationConstraint, point: OptimPoint): NestedNumbers
```

**See Also:** [`evaluateOptimExpr`](../e/evaluateOptimExpr.md) · [`findiis`](../f-1/findiis.md) · [`findindex`](../f-1/findindex.md) · [`issatisfied`](issatisfied.md) · [`optimvalues`](../o/optimvalues.md) · [`prob2struct`](../p/prob2struct.md) · [`solveOptimProblem`](../s-2/solveOptimProblem.md) · [`solvers`](../s-2/solvers.md)
<!-- END GENERATED -->

Constraint violation of an optimization constraint at a point (MATLAB `infeasibility`).

## Details

- `infeasibility(constr, point?)` walks the constraint array `constr` — built with `le`, `ge`, `eq` on optimization expressions — and returns the non-negative violations at the point, the size of the array; a violated inequality reports how far out it is, an equality its residual norm.
- The point argument omits when the constraint carries its own values; unknown variable names throw.

## Examples

### Basic Examples

Only the second entry violates `x <= 1`:

```ts
const x = optimvar('x', 2);
infeasibility(x.le(1), { x: [0, 3] }); // => [0, 2]
```

## See Also

[`issatisfied`](issatisfied.md) reduces the report to booleans, and [`evaluateOptimExpr`](../e/evaluateOptimExpr.md) evaluates expressions the same way.
