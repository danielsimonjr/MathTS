# pagetranspose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/page-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/page-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
pagetranspose<T extends TensorBoxLike>(X: T, opts?: PageOrderOptions): T
pagetranspose(X: DenseMatrix, opts?: PageOrderOptions): DenseMatrix
pagetranspose(X: PageArrayInput, opts?: PageOrderOptions): unknown
```

**See Also:** [`pagectranspose`](pagectranspose.md) · [`pageeig`](pageeig.md) · [`pageinv`](pageinv.md) · [`pagemldivide`](pagemldivide.md) · [`pagemrdivide`](pagemrdivide.md) · [`pagenorm`](pagenorm.md) · [`pagesvd`](pagesvd.md)
<!-- END GENERATED -->

Transpose the 2-D pages of a stacked array.

## Details

- `pagetranspose(X, opts?)` transposes each `m × n` page of the last two axes without conjugation; `pagectranspose` adds the conjugate.

## Options

- `opts.pageOrder` — `'last'` (default) treats the final two axes as matrix rows and columns. Use `'first'` for arrays shaped `(rows, columns, ...batch)`.

## Examples

### Basic Examples

```ts
pagetranspose([
  [
    [1, 2],
    [3, 4],
  ],
]); // => [[[1, 3], [2, 4]]]
```

## See Also

[`pagectranspose`](pagectranspose.md) conjugates, and [`pageinv`](pageinv.md) in the same family inverts pages.
