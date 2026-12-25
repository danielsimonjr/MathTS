# svdvals

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/eigh-svd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/eigh-svd.ts)

**Surfaces:** functions export

**Usage**

```ts
svdvals(A: LinalgMatrixInput | readonly unknown[]): number[] | unknown[]
```

**See Also:** [`condeig`](../c-1/condeig.md) · [`eigh`](../e-f/eigh.md) · [`eigsK`](../e-f/eigsK.md) · [`eigvalsh`](../e-f/eigvalsh.md) · [`gsvd`](../g-i/gsvd.md) · [`svdappend`](../s-2/svdappend.md) · [`svdsketch`](../s-2/svdsketch.md)
<!-- END GENERATED -->

Singular values of a matrix or a batched stack.

## Details

- `svdvals(A)` returns the descending singular values of a 2-D matrix (length `min(m, n)`); a batched `(..., m, n)` nested input returns a `(..., min(m, n))` array of per-page lists.

## Options

- None.

## Examples

### Basic Examples

```ts
svdvals([
  [3, 0],
  [0, 4],
]); // => [4, 3]
```

## See Also

[`svd`](../s-2/svd.md) adds the factors, and [`normest`](../m-n/normest.md)-style estimators approximate the top one.
