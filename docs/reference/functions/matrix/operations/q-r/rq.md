# rq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/qr/qr-family.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/qr/qr-family.ts)

**Surfaces:** package root

**Usage**

```ts
rq(A: DecompositionMatrixInput): RQResult
```

**See Also:** [`lq`](../l/lq.md) · [`ql`](ql.md)
<!-- END GENERATED -->

The RQ decomposition `A = R · Q` derived from the QR decomposition.

## Details

- `rq(A)` reverses the rows of `A`, transposes, runs the reduced Gram-Schmidt [`qr`](../../../functions/factories/m-r/qr.md), and flips the two factors back.
- `R` is `m × k` upper-triangular, `Q` is `k × n` with orthonormal rows (`Q · Qᵀ = I`), and `k = min(m, n)`.
- The factors are `DenseMatrix` for every accepted input shape: `DenseMatrix`, `SparseMatrix`, nested arrays, a square `Float64Array` or a `{ data, rows, cols }` descriptor.

## Examples

### Basic Examples

```ts
rq([
  [12, -51, 4],
  [6, 167, -68],
  [-4, 24, -41],
]).R.toArray(); // => [[16.16949328189148, -39.90406135485202, -30.119982974680987], [0, 111.23411417645761, 142.04214812293847], [0, 0, 47.67598976424087]]
```

## See Also

[`lq`](../l/lq.md) and [`ql`](ql.md) are the sibling reductions, and [`qr`](../../../functions/factories/m-r/qr.md) is the primitive all three reuse.
