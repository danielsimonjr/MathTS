# norm2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/svd-derived.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/svd-derived.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
norm2(...args: unknown[]): number | UnitInstance | Unit
```

**See Also:** [`cond`](../c-3/cond.md) · [`lowRankApprox`](../l-4/lowRankApprox.md) · [`normFro`](normFro.md) · [`pinv`](../p-1/pinv.md) · [`singularValues`](../s-2/singularValues.md)
<!-- END GENERATED -->

2-norm (spectral norm of a matrix, Euclidean norm of a vector), preserving `Unit` dimensions.

## Details

- `A` — Scalar, vector (as a column over the matrix path), or 2-D array.

## Examples

### Basic Examples

```ts
norm2([
  [3, 0],
  [0, 2],
]); // => 3
norm2([[3], [4]]); // => 5
```

## See Also

[`normFro`](normFro.md) is the entry-wise Frobenius norm, [`singularValues`](../s-2/singularValues.md) the parts.
