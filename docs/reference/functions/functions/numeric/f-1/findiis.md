# findiis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optim-problem/optim-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optim-problem/optim-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
findiis(target: OptimizationProblem | EquationProblem | FindiisFields): InfeasibleSubset
```

**See Also:** [`evaluateOptimExpr`](../e/evaluateOptimExpr.md) · [`findindex`](findindex.md) · [`infeasibility`](../i/infeasibility.md) · [`issatisfied`](../i/issatisfied.md) · [`optimvalues`](../o/optimvalues.md) · [`prob2struct`](../p/prob2struct.md) · [`solveOptimProblem`](../s-2/solveOptimProblem.md) · [`solvers`](../s-2/solvers.md)
<!-- END GENERATED -->

Irreducible infeasible subset of a linear program (MATLAB `findiis`).

## Details

- `findiis(prob, options?)` hunts the smallest subset of the linear constraints and bounds whose members contradict each other — removing any one member lets the rest admit a solution — and returns `{ infeasible, members, ... }`; a feasible problem reports `infeasible: false` with empty `members`.
- The record shape `{ A, b, Aeq, beq, lb, ub, intcon }` substitutes for a problem object; nonlinear constraints and semicontinuous variables throw a `RangeError`.
- Each member carries its name and row, so the report feeds constraint-editing directly.

## Examples

### Basic Examples

Two opposite half-spaces cannot both hold:

```ts
const r = findiis({ A: [[1], [-1]], b: [1, -3], lb: [-5], ub: [5] });
r.infeasible; // => true
r.members.map((m) => m.name); // => ['A[0]', 'A[1]']
```

## See Also

[`intlinprog`](../i/intlinprog.md) solves feasible integer programs, and [`prob2struct`](../p/prob2struct.md) compiles a problem into the row form [`findiis`](findiis.md) reads.
