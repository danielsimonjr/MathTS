# pageeig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/page-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/page-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
pageeig(X: PageArrayInput, opts?: PageEigOptions): PageEigResult
```

**See Also:** [`pagectranspose`](pagectranspose.md) · [`pageinv`](pageinv.md) · [`pagemldivide`](pagemldivide.md) · [`pagemrdivide`](pagemrdivide.md) · [`pagenorm`](pagenorm.md) · [`pagesvd`](pagesvd.md) · [`pagetranspose`](pagetranspose.md)
<!-- END GENERATED -->

Eigenvalues and eigenvectors of stacked square pages.

## Details

- `pageeig(X, opts?)` runs `eig` on every square page of the last two axes, returning `{ values, vectors, vectorsIm }` (the vector sets only with the default `computeVectors`).
- `opts.computeVectors: false` returns just the values and `opts.vectorLayout` chooses rows or columns; `opts.pageOrder` handles the page axis.

## Options

- `opts.computeVectors` — skip vectors when `false`.
- `opts.vectorLayout` — `'columns'` (default) or `'rows'`.
- `opts.pageOrder` — `'last'` (default) treats the final two axes as matrix rows and columns. Use `'first'` for arrays shaped `(rows, columns, ...batch)`.

## Examples

### Basic Examples

```ts
pageeig([
  [
    [2, 1],
    [1, 2],
  ],
]).values; // => [[{ re: 3, im: 0 }, { re: 1, im: 0 }]]
```

## See Also

[`pagesvd`](pagesvd.md) is the singular-value family member, and [`eigBatched`](../e/eigBatched.md) carries the same page loop under its own name.
