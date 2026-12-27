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

LQ decomposition: `A = L · Q` with lower-triangular `L` and orthonormal-row `Q`.

## Details

- Derived from the QR primitive by transposing: `Aᵀ = Q₁ R₁` gives `L = R₁ᵀ` and `Q = Q₁ᵀ`, so the thin factors are `(m x k, k x n)` with `k = min(m, n)`.
- `Q` has orthonormal rows (`Q · Qᵀ = I`), matching the QR convention of the family.
- Accepted inputs are the decomposition reader's union (nested arrays, `DenseMatrix`, sparse, boxed, packed square `Float64Array`, descriptor).

## Examples

### Basic Examples

```ts
const r = lq(
  parallelMatrix([
    [1, 0],
    [1, 1],
  ])
);
r.L.toArray(); // => [[1, 0], [1, 1]]
r.Q.toArray(); // => [[1, 0], [0, 1]]
```

## See Also

[`ql`](../q-r/ql.md), [`rq`](../q-r/rq.md), [`qrPivoted`](../q-r/qrPivoted.md).
