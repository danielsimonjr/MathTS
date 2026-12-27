# optimproblem

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optim-problem/optim-problem-solver.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optim-problem/optim-problem-solver.ts)

**Surfaces:** functions export

**Usage**

```ts
optimproblem(fields: OptimproblemFields = {}): OptimizationProblem
```

**See Also:** [`eqnproblem`](../e/eqnproblem.md)
<!-- END GENERATED -->

Optimization problem with objective and constraints (MATLAB `optimproblem`).

## Details

- `optimproblem({ objective, constraints?, description? })` bundles the objective expression (minimized by default; `objectiveSense: 'maximize'` flips it) with the constraint array into a problem solve-ready via `solve(x0?, options?)` or `solveOptimProblem`.
- The result exposes the fields as properties; `eqnproblem` is the equation counterpart.

## Examples

### Basic Examples

A bounded quadratic program:

```ts
const x = optimvar('x');
const prob = optimproblem({ objective: x.plus(1) });
prob.objectiveSense; // => 'minimize'
```

## See Also

[`optimvar`](optimvar.md) declares the variables, [`evaluateOptimExpr`](../e/evaluateOptimExpr.md) reads values back, and [`solveOptimProblem`](../s-2/solveOptimProblem.md) dispatches.
