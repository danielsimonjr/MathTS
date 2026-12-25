# ql

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/qr/qr-family.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/qr/qr-family.ts)

**Surfaces:** package root

**Usage**

```ts
ql(A: DecompositionMatrixInput): QLResult
```

**See Also:** [`lq`](../l/lq.md) · [`rq`](rq.md)
<!-- END GENERATED -->

The QL decomposition `A = Q · L` derived from the QR decomposition.

## Details

- `ql(A)` reverses the columns of `A`, runs the reduced Gram-Schmidt [`qr`](../../../functions/factories/m-r/qr.md), and flips the factors back, so `Q`'s last column aligns with `A`'s last column.
- `Q` is `m × k` with orthonormal columns (`Qᵀ · Q = I`), `L` is `k × n` lower-triangular, and `k = min(m, n)`.
- The result holds `DenseMatrix` factors for every accepted input shape: `DenseMatrix`, `SparseMatrix`, nested arrays, a square `Float64Array` or a `{ data, rows, cols }` descriptor.

## Examples

### Basic Examples

```ts
ql([
  [-1, 3],
  [2, 1],
]).Q.toArray(); // => [[-0.31622776601683794, 0.9486832980505138], [0.9486832980505139, 0.31622776601683794]]
ql([
  [-1, 3],
  [2, 1],
]).L.toArray(); // => [[2.2135943621178655, 0], [-0.3162277660168379, 3.1622776601683795]]
```

## See Also

[`lq`](../l/lq.md) and [`rq`](rq.md) are the sibling reductions, and [`qr`](../../../functions/factories/m-r/qr.md) is the primitive all three reuse.
