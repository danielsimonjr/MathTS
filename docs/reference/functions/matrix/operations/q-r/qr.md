# qr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/qr/qr.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/qr/qr.ts)

**Surfaces:** package root

**Usage**

```ts
qr(A: DecompositionMatrixInput, opts?: { mode?: 'reduced' | 'full' | 'complete'; }): QRResult
qr(A: DecompositionMatrixInput, opts: { mode: 'r'; }): QRRResult
qr(A: DecompositionMatrixInput, opts: { mode: 'raw'; }): QRRawResult
qr(A: DecompositionMatrixInput, opts?: QROptions): QRResult | QRRResult | QRRawResult
```

<!-- END GENERATED -->

The QR decomposition `A = Q · R` of a matrix.

## Details

- `qr(A)` returns `{ Q, R }` in reduced (thin) form: `Q` is `m × k` with orthonormal columns, `R` is `k × n` upper-triangular, and `k = min(m, n)`; `A = Q · R` holds to `1e-12`.
- Gram-Schmidt with one re-orthogonalization pass builds the factors; a rank-deficient column falls back to an orthonormal vector, so `R`'s diagonal then reads `0`.
- For `min(m, n) >= 256` with the WASM multiply backend active, a blocked variant runs the trailing projections through the synchronous WASM SIMD GEMM.
- The factors scale to the entry window `[2^-1023, 2^1023]` before the Gram-Schmidt steps, so extreme inputs do not overflow the squared norms.
- `A` may be a `DenseMatrix`, a `SparseMatrix`, a nested array, a square `Float64Array` or a `{ data, rows, cols }` descriptor.

## Options

- `mode: 'reduced'` (default) — thin factors `(m × k, k × n)`.
- `mode: 'full'` or `'complete'` — square `Q` `(m × m)` and `(m × n)` `R`.
- `mode: 'r'` — return `{ R }` alone.
- `mode: 'raw'` — return the packed Householder factors `{ h, tau }` of LAPACK `dgeqrf` / NumPy `mode='raw'`.

## Examples

### Basic Examples

```ts
const { Q, R } = qr([
  [12, -51, 4],
  [6, 167, -68],
  [-4, 24, -41],
]);
R[0]; // => [14, 21, -14.000000000000002]
R[1]; // => [0, 174.99999999999997, -70.00000000000001]
R[2]; // => [0, 0, 35]
```

## See Also

[`qrPivoted`](qrPivoted.md) reveals the numerical rank, and the `lq`, `rq` and `ql` reductions reuse this primitive.
