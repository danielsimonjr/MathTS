# eigvalsh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/eigh-svd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/eigh-svd.ts)

**Surfaces:** functions export

**Usage**

```ts
eigvalsh(A: LinalgMatrixInput, options?: Omit<EighOptions, 'eigvalsOnly' | 'eigvals_only'>): number[]
```

**See Also:** [`condeig`](../c-2/condeig.md) · [`eigh`](eigh.md) · [`eigsK`](eigsK.md) · [`gsvd`](../f-h/gsvd.md) · [`svdappend`](../s-3/svdappend.md) · [`svdsketch`](../s-3/svdsketch.md) · [`svdvals`](../s-3/svdvals.md)
<!-- END GENERATED -->

Eigenvalues of a symmetric or Hermitian matrix in ascending order.

## Details

- `eigvalsh(A, options?)` returns the ascending eigenvalues only. The triangle and generalized-problem options match [`eigh`](eigh.md).
- The SciPy contract of ascending order and one triangle read holds.

## Options

- `options.uplo` / `options.lower` — which triangle to read (default lower).
- `options.b`, `options.type` — generalized problem type (default `1`).
- `options.subsetByIndex` / `subset_by_index` — inclusive index range.
- `options.subsetByValue` / `subset_by_value` — half-open value interval.

## Examples

### Basic Examples

```ts
eigvalsh([
  [4, 1],
  [1, 3],
]); // => [2.381966011250105, 4.618033988749895]
```

## See Also

[`eigh`](eigh.md) adds the vectors, and [`eigvals`](eigvals.md) handles nonsymmetric matrices.
