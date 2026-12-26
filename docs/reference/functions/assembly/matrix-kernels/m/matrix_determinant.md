# matrix_determinant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/matrix-kernels/decomposition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/matrix-kernels/decomposition.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_determinant(a: Float64Array, n: i32, work: Float64Array): f64
```

**See Also:** [`matrix_cholesky`](matrix_cholesky.md) · [`matrix_inverse`](matrix_inverse.md) · [`matrix_lu_decompose`](matrix_lu_decompose.md) · [`matrix_qr_decompose`](matrix_qr_decompose.md)
<!-- END GENERATED -->

Determinant of a square matrix through LU.

## Details

- `matrix_determinant(a, n, work)` factors the `n*n` row-major `a` in the scratch buffer `work` and returns `(-1)^swaps` times the scaled product of the diagonal of `U`.
- Before the final step, a pivot whose magnitude is at most `1e-14` times the sum of the absolute elimination terms gives a zero determinant. The last pivot enters the product without this check, so a singular matrix can give a small rounding residue.
- The exponent of the product is tracked separately, so differently scaled pivots can cancel.

## Examples

### Basic Examples

```ts
matrix_determinant(
  new Float64Array([4, 7, 2, 9, 3, -1, 4, 7, 2, 5, 2, 9, 3, 5, 1, 1]),
  4,
  new Float64Array(16)
); // => 162.00000000000003
```

## See Also

[matrix_lu_decompose](matrix_lu_decompose.md) flags singular matrices with a status code, and [matrix_inverse](matrix_inverse.md) solves the dense inverse.
