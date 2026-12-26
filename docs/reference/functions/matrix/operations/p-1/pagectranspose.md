# pagectranspose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/page-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/page-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
pagectranspose<T extends TensorBoxLike>(X: T, opts?: PageOrderOptions): T
pagectranspose(X: DenseMatrix, opts?: PageOrderOptions): DenseMatrix
pagectranspose(X: PageArrayInput, opts?: PageOrderOptions): unknown
```

**See Also:** [`pageeig`](pageeig.md) · [`pageinv`](pageinv.md) · [`pagemldivide`](pagemldivide.md) · [`pagemrdivide`](pagemrdivide.md) · [`pagenorm`](pagenorm.md) · [`pagesvd`](pagesvd.md) · [`pagetranspose`](pagetranspose.md)
<!-- END GENERATED -->

Conjugate-transpose the 2-D pages of a stacked array.

## Details

- `pagectranspose(X, opts?)` conjugates and transposes each `m × n` page of the last two axes, with the page-order option of the other page functions.

## Options

- `opts.pageOrder` — `'last'` (default) transposes the final two axes. Choose `'first'` for an input of shape `(rows, columns, ...batch)`.

## Examples

### Basic Examples

```ts
pagectranspose([
  [
    [1, 2],
    [3, 4],
  ],
]); // => [[[1, 3], [2, 4]]]
```

## See Also

[`pagetranspose`](pagetranspose.md) drops the conjugation, and [`pageinv`](pageinv.md) in the same family inverts pages.
