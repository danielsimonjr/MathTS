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

RQ decomposition: `A = R · Q` with upper-triangular `R` and orthonormal-row `Q`.

## Details

- Derived from the QR primitive by reversing A's row order, transposing, running the reduced QR, and un-flipping the factors; the thin pairing is `(m x k, k x n)`, `k = min(m, n)`.
- `Q` has orthonormal rows (`Q · Qᵀ = I`).

## Examples

### Basic Examples

```ts
(() => {
  const r = rq(
    parallelMatrix([
      [1, 1],
      [0, 1],
    ])
  );
  return r.R.toArray();
})(); // => [[1, 1], [0, 1]]
```

## See Also

[`lq`](../l/lq.md), [`ql`](ql.md), [`qrPivoted`](qrPivoted.md).
