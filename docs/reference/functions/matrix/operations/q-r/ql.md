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

QL decomposition: `A = Q · L` with orthonormal-column `Q` and lower-triangular `L`.

## Details

- Derived from the QR primitive by reversing the column order before the factorization and un-flipping the factors afterwards.
- The thin factors are `(m x k, k x n)` with `k = min(m, n)`; `L` is lower-triangular.

## Examples

### Basic Examples

```ts
(() => {
  const r = ql(
    parallelMatrix([
      [1, 1],
      [0, 1],
    ])
  );
  return r.L.toArray();
})(); // => [[0.7071067811865475, 0], [0.7071067811865476, 1.4142135623730951]]
```

## See Also

[`lq`](../l/lq.md), [`rq`](rq.md), [`qrPivoted`](qrPivoted.md).
