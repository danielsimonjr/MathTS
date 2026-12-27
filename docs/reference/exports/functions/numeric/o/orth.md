# orth

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/linalg-svd-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/linalg-svd-extra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
orth(a: number[][], opts?: OrthOptions): number[][]
orth(a: VectorMatrix, opts?: OrthOptions): OutputMatrix
```

<!-- END GENERATED -->

Orthonormal basis of a matrix range (MATLAB `orth`).

## Details

- `orth(A)` returns the columns of an orthonormal basis of `A`'s range, via the SVD; the count is the numerical rank, and the result satisfies `A = Q R` up to scaling in the range.

## Examples

### Basic Examples

The two columns of this matrix are already near-orthogonal:

```ts
orth([
  [3, 1],
  [4, 2],
]); // => [[0.5760484367663208, 0.8174155604703633], [0.8174155604703633, -0.5760484367663209]]
```

## See Also

[`svds`](../s-3/svds.md) of the same module reads the singular values, and the matrix package's [`qr`](../../factories/m-r/qr.md) carries the factorized form.
