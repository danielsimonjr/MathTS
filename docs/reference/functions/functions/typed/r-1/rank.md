# rank

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/other.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/other.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rank(AInput: NativeMatrixInput<number[][]>, tol?: f64): i32
```

**See Also:** [`chebyshevApprox`](../c-2/chebyshevApprox.md) · [`linprog`](../l-3/linprog.md) · [`nullspace`](../n-2/nullspace.md) · [`padeApproximant`](../p-1/padeApproximant.md) · [`quadprog`](../q/quadprog.md) · [`residue`](residue.md) · [`solvePDE`](../s-2/solvePDE.md)
<!-- END GENERATED -->

Rank of a matrix by singular values, with an optional tolerance.

## Details

- `A` — Coordinate matrix.
- `tol` — Singular-value cutoff (default the numpy formula).

## Examples

### Basic Examples

```ts
rank([
  [1, 2],
  [2, 4],
]); // => 1
```

## See Also

[`matrixRank`](../m-1/matrixRank.md) (RREF form).
