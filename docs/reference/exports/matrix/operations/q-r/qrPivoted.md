# qrPivoted

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/qr/qr-pivoted.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/qr/qr-pivoted.ts)

**Surfaces:** package root

**Usage**

```ts
qrPivoted(A: DecompositionMatrixInput, opts?: QRPivotedOptions): QRPivotedResult
```

<!-- END GENERATED -->

Rank-revealing QR with Businger-Golub column pivoting: `A[:, P] = Q · R`.

## Details

- Each step pivots the remaining column of largest norm into place, so `|R[i, i]|` is non-increasing and the diagonal is a reliable numerical-rank indicator.
- Returns `{ Q, R, P, rank }`: the orthonormal `Q` (m x k), the triangular `R` (k x n), the column permutation `P` (`P[j]` is the original column now at position `j`), and the count of `|R[i, i]| > tolerance · |R[0, 0]|` (default `tolerance` 1e-10).
- The Householder steps square the entries, so the kernel scales the input by exact powers of 2 into a safe window and scales `R` back; `Q`, `P` and the rank are scale-free.

## Examples

### Basic Examples

```ts
const r = qrPivoted(
  parallelMatrix([
    [0, 1],
    [0, 2],
  ])
);
r.P; // => [1, 0]
r.rank; // => 1
r.R.toArray(); // => [[2.23606797749979, 0], [0, 0]]
qrPivoted(
  parallelMatrix([
    [1, 0],
    [0, 2],
  ])
).Q.toArray(); // => [[0, 1], [1, 0]]
```

## See Also

[`lq`](../l/lq.md), [`ql`](ql.md), [`rq`](rq.md), [`svdWasm`](../s-2/svdWasm.md).
