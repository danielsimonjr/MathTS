# pagemldivide

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/page-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/page-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
pagemldivide<T extends TensorBoxLike>(A: T, B: PageArrayInput, opts?: PageOrderOptions): T
pagemldivide(A: PageArrayInput, B: PageArrayInput, opts?: PageOrderOptions): unknown
```

**See Also:** [`pagectranspose`](pagectranspose.md) · [`pageeig`](pageeig.md) · [`pageinv`](pageinv.md) · [`pagemrdivide`](pagemrdivide.md) · [`pagenorm`](pagenorm.md) · [`pagesvd`](pagesvd.md) · [`pagetranspose`](pagetranspose.md)
<!-- END GENERATED -->

Solve `A·X = B` page by page (left division).

## Details

- `pagemldivide(A, B, opts?)` solves the linear system of each page pair (the pages of `A` square) with a broadcast of the batch axes like MATLAB's `pagemldivide`.
- The output page has the shape `A`-columns × `B`-columns.

## Options

- `opts.pageOrder` — `'last'` (default) treats the final two axes as matrix rows and columns. Use `'first'` for arrays shaped `(rows, columns, ...batch)`.

## Examples

### Basic Examples

```ts
pagemldivide(
  [
    [
      [2, 0],
      [0, 4],
    ],
  ],
  [[[2], [8]]]
); // => [[[1], [2]]]
```

## See Also

[`pagemrdivide`](pagemrdivide.md) solves from the right, and [`pageinv`](pageinv.md) inverts the pages.
