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

The rank-revealing column-pivoted QR decomposition.

## Details

- `qrPivoted(A)` returns `{ Q, R, P, rank }`: `A[:, P] = Q · R` with a Householder QR that pivots the remaining column of largest norm into place at every step.
- `P[j]` is the original column moved to position `j`. The pivoting makes `|R[0,0]| >= |R[1,1]| >= ...`, so the diagonal of `R` is a reliable rank indicator, unlike the unpivoted [`qr`](../../../functions/factories/m-r/qr.md).
- `rank` counts the diagonal entries with `|R[i,i]| > tolerance · |R[0,0]|` (default relative tolerance `1e-10`).
- `Q` is `m × k` and `R` is `k × n` with `k = min(m, n)`; `Q` and `R` are `DenseMatrix` values.

## Options

- `opts.tolerance` — relative rank tolerance (default `1e-10`).

## Examples

### Basic Examples

```ts
const { Q, R, P, rank } = qrPivoted(
  [
    [1, 0],
    [0, 1e-13],
  ],
  { tolerance: 1e-10 }
);
P; // => [0, 1]
rank; // => 1
R.toArray(); // => [[1, 0], [0, 1e-13]]
```

## See Also

[`qr`](../../../functions/factories/m-r/qr.md) is the unpivoted form, and [`pinv`](../../../functions/typed/p-1/pinv.md) reads the same numerical rank from the singular values.
