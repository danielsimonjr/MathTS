# pageinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/page-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/page-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
pageinv<T extends TensorBoxLike>(X: T, opts?: PageOrderOptions): T
pageinv(X: DenseMatrix, opts?: PageOrderOptions): DenseMatrix
pageinv(X: PageArrayInput, opts?: PageOrderOptions): unknown
```

**See Also:** [`pagectranspose`](pagectranspose.md) · [`pageeig`](pageeig.md) · [`pagemldivide`](pagemldivide.md) · [`pagemrdivide`](pagemrdivide.md) · [`pagenorm`](pagenorm.md) · [`pagesvd`](pagesvd.md) · [`pagetranspose`](pagetranspose.md)
<!-- END GENERATED -->

Invert the 2-D pages of a stacked array.

## Details

- `pageinv(X, opts?)` inverts each square page of the last two axes; pages must be square.
- An `invBatched` call is this entry with the default page order.

## Options

- `opts.pageOrder` — `'last'` (default) treats the final two axes as matrix rows and columns. Use `'first'` for arrays shaped `(rows, columns, ...batch)`.

## Examples

### Basic Examples

```ts
pageinv([
  [
    [2, 0],
    [0, 4],
  ],
])[0]; // => [[0.5, 0], [0, 0.25]]
```

## See Also

[`pagemldivide`](pagemldivide.md) solves instead of inverting, and [`invBatched`](../i-j/invBatched.md) is the batched alias.
