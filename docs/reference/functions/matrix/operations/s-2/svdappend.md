# svdappend

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/eigh-svd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/eigh-svd.ts)

**Surfaces:** functions export

**Usage**

```ts
svdappend(U: LinalgMatrixInput, S: readonly number[] | Float64Array, V: LinalgMatrixInput, B: LinalgMatrixInput, options?: SvdAppendOptions): SvdAppendResult
```

**See Also:** [`condeig`](../c-1/condeig.md) · [`eigh`](../e-f/eigh.md) · [`eigsK`](../e-f/eigsK.md) · [`eigvalsh`](../e-f/eigvalsh.md) · [`gsvd`](../g-i/gsvd.md) · [`svdsketch`](svdsketch.md) · [`svdvals`](../s-3/svdvals.md)
<!-- END GENERATED -->

Incremental SVD update when appending rows or columns.

## Details

- `svdappend(U, S, V, B, options?)` folds new columns `B` (default, `axis: 'col'`) or rows (`axis: 'row'`) into the existing economy SVD `U·diag(S)·Vᵀ` with Brand's update, returning `{ U, S, V }`; `options.rank` and `options.tolerance` truncate the updated factors.

## Options

- `options.axis` — `'col'` (default) or `'row'`.
- `options.rank` — cap the updated rank.
- `options.tolerance` — relative singular-value truncation.

## Examples

### Basic Examples

```ts
const base = svd(
  [
    [2, 0],
    [0, 1],
  ],
  { fullMatrices: false }
);
const up = svdappend(base.U, base.S, base.V, [[1], [0]]);
up.S.length; // => 2
```

## See Also

[`svdsketch`](svdsketch.md) sketches from scratch, and [`svd`](svd.md) is the full computation.
