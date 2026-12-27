# incompleteLU

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/krylov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/krylov.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
incompleteLU(aInput: NativeMatrixInput<readonly number[][]>): { L: number[][]; U: number[][]; }
```

**See Also:** [`bicgstab`](../b-1/bicgstab.md) · [`cg`](../c-1/cg.md) · [`gmres`](../g-h/gmres.md) · [`incompleteCholesky`](incompleteCholesky.md) · [`minres`](../m/minres.md)
<!-- END GENERATED -->

Incomplete LU (ILU(0)) preconditioner with zero fill.

## Details

- `incompleteLU(A)` factors the square matrix `A` as `L U` where both factors keep exactly `A`'s nonzero pattern, dropping every fill-in — the ILU(0) scheme.
- The result `{ L, U }` supplies the `preconditioner` callback `(r) => U^-1 (L^-1 r)` of `gmres` and `bicgstab`.
- A dense matrix becomes the ordinary LU; the value of the method is on sparse patterns.

## Examples

### Basic Examples

```ts
incompleteLU([
  [4, 1],
  [1, 3],
]); // => { L: [[1, 0], [0.25, 1]], U: [[4, 1], [0, 2.75]] }
```

## See Also

[`incompleteCholesky`](incompleteCholesky.md) is the symmetric variant, and [`gmres`](../g-h/gmres.md)/[`bicgstab`](../b-1/bicgstab.md) consume it.
