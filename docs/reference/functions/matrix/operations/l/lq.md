# lq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/qr/qr-family.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/qr/qr-family.ts)

**Surfaces:** package root

**Usage**

```ts
lq(A: DecompositionMatrixInput): LQResult
```

**See Also:** [`ql`](../q-r/ql.md) · [`rq`](../q-r/rq.md)
<!-- END GENERATED -->

The LQ decomposition `A = L · Q` derived from the QR decomposition.

## Details

- `lq(A)` runs the reduced Gram-Schmidt [`qr`](../../../functions/factories/m-r/qr.md) on `Aᵀ` and transposes the two factors: `L = R₁ᵀ`, `Q = Q₁ᵀ`.
- `L` is `m × k` lower-triangular, `Q` is `k × n` with orthonormal rows (`Q · Qᵀ = I`), and `k = min(m, n)`.
- The factors are `DenseMatrix` for every accepted input shape: `DenseMatrix`, `SparseMatrix`, nested arrays, a square `Float64Array` or a `{ data, rows, cols }` descriptor.

## Examples

### Basic Examples

```ts
lq([
  [1, 2, 3],
  [4, 5, 6],
]).L.toArray(); // => [[3.7416573867739413, 0], [8.55235974119758, 1.9639610121239313]]
lq([
  [1, 2, 3],
  [4, 5, 6],
]).Q.toArray()[0]; // => [0.2672612419124244, 0.5345224838248488, 0.8017837257372732]
```

## See Also

[`ql`](../q-r/ql.md) and [`rq`](../q-r/rq.md) are the sibling reductions, and [`qr`](../../../functions/factories/m-r/qr.md) is the primitive all three reuse.
