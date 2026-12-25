# linprog

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/other.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/other.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
linprog<V extends ScientificVector>(objective: V, constraints: NativeMatrixInput<number[][]>, rhs: ScientificVector): ProgramSolution<V> | null
linprog(objective: ScientificVector, opts: LinprogOptions): LinprogResult
```

**See Also:** [`chebyshevApprox`](../c-2/chebyshevApprox.md) · [`nullspace`](../n-2/nullspace.md) · [`padeApproximant`](../p-1/padeApproximant.md) · [`quadprog`](../q/quadprog.md) · [`rank`](../r-1/rank.md) · [`residue`](../r-1/residue.md) · [`solvePDE`](../s-2/solvePDE.md)
<!-- END GENERATED -->

Linear programming: minimize the objective under linear constraints.

## Details

- `objective` — Cost vector.
- `constraints`, [`rhs`](../../cas/r/rhs.md) — Inequality system (defaults to `<=`).
- Returns the optimal variable values, or `null` when infeasible.

## Examples

### Basic Examples

```ts
linprog([1, 1], [[1, 1]], [2]); // => [0, 0]
```

## See Also

[[`quadprog`](../q/quadprog.md)](../q/quadprog.md) adds a quadratic term.
