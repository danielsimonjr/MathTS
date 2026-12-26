# incompleteCholesky

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/krylov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/krylov.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
incompleteCholesky(aInput: NativeMatrixInput<readonly number[][]>): { L: number[][]; }
```

**See Also:** [`bicgstab`](../b-1/bicgstab.md) · [`cg`](../c-1/cg.md) · [`gmres`](../g-h/gmres.md) · [`incompleteLU`](incompleteLU.md) · [`minres`](../m/minres.md)
<!-- END GENERATED -->

Incomplete Cholesky (IC(0)) preconditioner of a SPD matrix.

## Details

- `incompleteCholesky(A)` factors the symmetric positive-definite `A` as `L L^T` keeping the factor's sparsity pattern at the original matrix's nonzeros — zero fill — so the product differs from `A` only inside the dropped entries.
- The result `{ L }` feeds the `preconditioner` option of the Krylov solvers as `(r) => L^-T (L^-1 r)`.
- A structurally dense matrix reduces to the ordinary Cholesky factor.

## Examples

### Basic Examples

```ts
incompleteCholesky([
  [4, 1],
  [1, 3],
]);
// => { L: [[2, 0], [0.5, 1.6583123951777]] }
```

## See Also

[`incompleteLU`](incompleteLU.md) factors nonsymmetric matrices, and [`cg`](../c-1/cg.md) consumes the `'ic'` preconditioner it backs.
