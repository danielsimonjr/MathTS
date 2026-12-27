# pagemrdivide

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/page-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/page-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
pagemrdivide<T extends TensorBoxLike>(A: T, B: PageArrayInput, opts?: PageOrderOptions): T
pagemrdivide(A: PageArrayInput, B: PageArrayInput, opts?: PageOrderOptions): unknown
```

**See Also:** [`pagectranspose`](pagectranspose.md) · [`pageeig`](pageeig.md) · [`pageinv`](pageinv.md) · [`pagemldivide`](pagemldivide.md) · [`pagenorm`](pagenorm.md) · [`pagesvd`](pagesvd.md) · [`pagetranspose`](pagetranspose.md)
<!-- END GENERATED -->

Solve `X·B = A` page by page (right division).

## Details

- `pagemrdivide(A, B, opts?)` solves `X·B[p] = A[p]` per page (equivalently `Bᵀ·Xᵀ = Aᵀ`), so the pages of `B` must be square and the pages of `A` must have one column per row of `B`; the output page has the shape `A`-rows × `B`-rows.

## Options

- `opts.pageOrder` — `'last'` (default) treats the final two axes as matrix rows and columns. Use `'first'` for arrays shaped `(rows, columns, ...batch)`.

## Examples

### Basic Examples

```ts
pagemrdivide(
  [
    [
      [2, 4],
      [8, 0],
    ],
  ],
  [
    [
      [2, 0],
      [0, 4],
    ],
  ]
); // => [[[1, 1], [4, 0]]]
```

## See Also

[`pagemldivide`](pagemldivide.md) solves from the left.
