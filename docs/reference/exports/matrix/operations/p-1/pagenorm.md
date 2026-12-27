# pagenorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/page-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/page-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
pagenorm(X: PageArrayInput, pOrOpts?: MatrixNormOptions['ord'] | PageNormOptions, opts?: PageOrderOptions): unknown
```

**See Also:** [`pagectranspose`](pagectranspose.md) · [`pageeig`](pageeig.md) · [`pageinv`](pageinv.md) · [`pagemldivide`](pagemldivide.md) · [`pagemrdivide`](pagemrdivide.md) · [`pagesvd`](pagesvd.md) · [`pagetranspose`](pagetranspose.md)
<!-- END GENERATED -->

Matrix norm of each 2-D page.

## Details

- `pagenorm(X, p?, opts?)` computes one matrix norm per page: `p = 2` (default), `'fro'`, `'nuc'`, `1`, `-1`, `-2`, `Infinity`, or `-Infinity`; a string-page or options argument carries the norm key.

## Options

- `p` — the norm order (default `2`).
- `opts.pageOrder` — `'last'` (default) treats the final two axes as matrix rows and columns. Use `'first'` for arrays shaped `(rows, columns, ...batch)`.

## Examples

### Basic Examples

```ts
pagenorm([
  [
    [3, 0],
    [0, 4],
  ],
]); // => [4]
```

## See Also

[`matrixNorm`](../m/matrixNorm.md) is the flat-array entry, and [`pagesvd`](pagesvd.md) gives the nuclear norm's ingredients.
