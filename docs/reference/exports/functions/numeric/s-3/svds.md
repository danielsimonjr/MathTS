# svds

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/svds.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/svds.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
svds(AInput: NativeMatrixInput<number[][]>, k = 1, opts?: SvdsOptions): SvdsResult
```

<!-- END GENERATED -->

Largest singular triples of a sparse operator (SciPy `svds`).

## Details

- `svds(A, k?)` computes the `k` largest (or `k` smallest via `opts.which: 'SM'`) singular values and vectors of a dense or matrix-free operator by Lanczos-style projection, returning `{ U, s, V }`; the operator is never formed.

## Examples

### Basic Examples

The diagonal matrix's top pair:

```ts
svds(
  [
    [2, 0],
    [0, 3],
  ],
  1
).s; // => [2.9999999999999996]
```

## See Also

[`eigsh`](../e/eigsh.md) reads symmetric spectra, [`orth`](../o/orth.md) builds orthonormal ranges, and the matrix package's [`svd`](../../../matrix/operations/s-2/svd.md) is the dense full call.
