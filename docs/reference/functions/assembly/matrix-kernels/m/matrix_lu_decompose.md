# matrix_lu_decompose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/matrix-kernels/decomposition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/matrix-kernels/decomposition.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_lu_decompose(a: Float64Array, n: i32, l_out: Float64Array, u_out: Float64Array, perm_out: Int32Array): i32
```

**See Also:** [`matrix_cholesky`](matrix_cholesky.md) · [`matrix_determinant`](matrix_determinant.md) · [`matrix_inverse`](matrix_inverse.md) · [`matrix_qr_decompose`](matrix_qr_decompose.md)
<!-- END GENERATED -->

LU decomposition with partial pivoting: `P * A = L * U`.

## Details

- `matrix_lu_decompose(a, n, l_out, u_out, perm_out)` writes the unit lower-triangular `L` (diagonal `1`), the upper-triangular `U`, and the row permutation into the caller's `n*n`, `n*n` and `n` buffers; `a` is read-only and row-major.
- `perm_out[i] = j` means the `i`-th row of `P*A` is the `j`-th row of `A`, and indexing starts at zero.
- A pivot counts as zero if its magnitude is at most `1e-14` times the sum of the absolute elimination terms for that entry. On the first step this requires an exact zero.
- The call returns `0` on success and `-1` when the matrix is singular under that rule.

## Examples

### Basic Examples

```ts
const L = new Float64Array(16);
const U = new Float64Array(16);
const P = new Int32Array(4);
matrix_lu_decompose(
  new Float64Array([4, 7, 2, 9, 3, -1, 4, 7, 2, 5, 2, 9, 3, 5, 1, 1]),
  4,
  L,
  U,
  P
); // => 0
Array.from(U.subarray(0, 4)); // => [4, 7, 2, 9]
Array.from(P); // => [0, 1, 2, 3]
```

### Scope

A zero leading entry forces a row exchange. The first row of `U` comes from the second row of the input.

```ts
const A = Float64Array.of(0, 2, 3, 4);
const L = new Float64Array(4);
const U = new Float64Array(4);
const perm = new Int32Array(2);
matrix_lu_decompose(A, 2, L, U, perm); // => 0
Array.from(perm); // => [1, 0]
Array.from(U); // => [3, 4, 0, 2]
```

## See Also

[matrix_cholesky](matrix_cholesky.md) factorizes the positive-definite case, and [matrix_inverse](matrix_inverse.md) reuses the same factorization.
