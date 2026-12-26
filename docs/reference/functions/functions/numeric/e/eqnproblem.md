# eqnproblem

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optim-problem/optim-problem-solver.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optim-problem/optim-problem-solver.ts)

**Surfaces:** functions export

**Usage**

```ts
eqnproblem(fields: EqnproblemFields = {}): EquationProblem
```

**See Also:** [`optimproblem`](../o/optimproblem.md)
<!-- END GENERATED -->

System of equations built from optimization expressions (MATLAB `eqnproblem`).

## Details

- `eqnproblem({ equations })` collects equation expressions — each built from `optimvar` variables through `plus`, `minus`, `power` and `eq` — into an `EquationProblem`.
- The problem solves with `solve(x0, options?)` (or the dispatcher `solveOptimProblem`), which Newton-solves the square system from the start point `x0` keyed by variable name and returns `.sol` under the same keys.
- A duplicate variable name throws, so every `optimvar` call needs its own name.

## Examples

### Basic Examples

The circle-line system, solved from the start `(2, 2)`:

```ts
const x = optimvar('x');
const y = optimvar('y');
const prob = eqnproblem({
  equations: { circle: x.power(2).plus(y.power(2)).eq(5), line: y.minus(x).eq(1) },
});
prob.solve({ x: 2, y: 2 }).sol.x; // => 0.9999999999999679
```

## See Also

[`optimproblem`](../o/optimproblem.md) builds the optimization counterpart, [`evaluateOptimExpr`](evaluateOptimExpr.md) evaluates the expressions numerically, and [`solveOptimProblem`](../s-2/solveOptimProblem.md) dispatches both.
