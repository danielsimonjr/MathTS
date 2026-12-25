# condest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/triangular/condest.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/triangular/condest.ts)

**Surfaces:** package root

**Usage**

```ts
condest(input: DenseMatrix | SparseMatrix, p?: number): number
```

<!-- END GENERATED -->

A 1-norm condition-number estimate of a square matrix that never forms the inverse.

## Details

- `condest(A)` returns an estimate of `‖A‖₁ · ‖A⁻¹‖₁` by Hager's power iteration (the Higham refinement): it applies `A⁻¹` and `A⁻ᵀ` to vectors through the LU factors of [`lu`](../../../functions/cas/j-l/lu.md), so each application costs O(n²) instead of an O(n³) inverse or SVD.
- The result is a lower-bound estimate, typically within a small factor of the true 1-norm condition number, not the exact value.
- `p` must be `1` (the default); any other value throws.
- `A` may be a `DenseMatrix` or a `SparseMatrix`; a sparse input is densified first and must stay within the solver's element limit. `condest` throws for a non-square matrix and returns `0` for an empty one.

## Examples

### Basic Examples

```ts
condest([
  [2, 0],
  [0, 1],
]); // => 2
condest([
  [2, 1],
  [1, 1],
]); // => 9
```

## See Also

[`cond`](../../../functions/typed/c-3/cond.md) computes the exact condition number, and [`lu`](../../../functions/cas/j-l/lu.md) gives the factors the estimator reuses.
