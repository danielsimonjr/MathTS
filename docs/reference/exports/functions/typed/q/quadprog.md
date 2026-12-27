# quadprog

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/other.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/other.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quadprog<V extends ScientificVector>(H: NativeMatrixInput<number[][]>, objective: V, A?: OptionalMatrix, b?: OptionalVector, Aeq?: OptionalMatrix, beq?: OptionalVector, lb?: OptionalVector | (number | null)[], ub?: OptionalVector | (number | null)[], x0?: OptionalVector): ProgramSolution<V>
quadprog(H: unknown, f: unknown, opts?: QuadprogOptions): QuadprogResult
```

**See Also:** [`chebyshevApprox`](../c-2/chebyshevApprox.md) · [`linprog`](../l-3/linprog.md) · [`nullspace`](../n-2/nullspace.md) · [`padeApproximant`](../p-1/padeApproximant.md) · [`rank`](../r-1/rank.md) · [`residue`](../r-1/residue.md) · [`solvePDE`](../s-2/solvePDE.md)
<!-- END GENERATED -->

Quadratic programming: minimize a convex quadratic under linear constraints.

## Details

- `H` — Quadratic (Hessian) matrix.
- `objective` — Linear objective vector.
- `A`, `b`, `Aeq`, `beq` — Inequality and equality constraints.

## Examples

### Basic Examples

```ts
quadprog(
  [
    [2, 0],
    [0, 2],
  ],
  [0, 0]
); // => [0, 0]
```

## See Also

[`linprog`](../l-3/linprog.md).
