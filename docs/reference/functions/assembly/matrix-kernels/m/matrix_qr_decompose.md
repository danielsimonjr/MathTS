# matrix_qr_decompose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/matrix-kernels/decomposition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/matrix-kernels/decomposition.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_qr_decompose(a: Float64Array, m: i32, n: i32, q_out: Float64Array, r_out: Float64Array, v_work: Float64Array | null): i32
```

**See Also:** [`matrix_cholesky`](matrix_cholesky.md) · [`matrix_determinant`](matrix_determinant.md) · [`matrix_inverse`](matrix_inverse.md) · [`matrix_lu_decompose`](matrix_lu_decompose.md)
<!-- END GENERATED -->

QR decomposition via Householder reflections.

## Details

- `matrix_qr_decompose(a, m, n, q_out, r_out, v_work)` writes the `m*n` upper-trapezoidal `R` and the `m*m` orthogonal factor into the caller's buffers, reading `a` read-only and row-major, with `m >= n` the intended shape.
- `q_out` stores **Qᵀ**: the reconstruction is `A = Qᵀ * R`, matching the matrix-package convention. Callers wanting `Q` itself transpose `q_out` with `matrix_transpose`.
- Pass a `Float64Array` of length at least `m` as `v_work` to hold the reflector and keep the call allocation-free; passing `null` allocates the vector internally, which the stub runtime never frees.
- The call returns `0` on success, and a column that is exactly zero is skipped rather than reflected.

## Examples

### Basic Examples

```ts
const Q = new Float64Array(16);
const R = new Float64Array(16);
matrix_qr_decompose(
  new Float64Array([12, -51, 4, 6, 167, -68, -4, 24, -41]),
  3,
  3,
  Q,
  R,
  new Float64Array(4)
); // => 0
Array.from(R.map((x) => Math.round(x * 1e9) / 1e9)); // => [-14, -21, 14, 0, -175, 70, 0, 0, 35, 0, 0, 0, 0, 0, 0, 0]
```

## See Also

[matrix_lu_decompose](matrix_lu_decompose.md) is the other general factorization, and [matrix_transpose](../../ops/m-2/matrix_transpose.md) turns `Qᵀ` into `Q`.
