# pagesvd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/page-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/page-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
pagesvd(X: PageArrayInput, opts: PageSvdOptions & ({ computeUv: false; } | { compute_uv: false; })): unknown
pagesvd(X: PageArrayInput, opts?: PageSvdOptions | 'econ' | 'full'): PageSvdResult
```

**See Also:** [`pagectranspose`](pagectranspose.md) · [`pageeig`](pageeig.md) · [`pageinv`](pageinv.md) · [`pagemldivide`](pagemldivide.md) · [`pagemrdivide`](pagemrdivide.md) · [`pagenorm`](pagenorm.md) · [`pagetranspose`](pagetranspose.md)
<!-- END GENERATED -->

SVD of each 2-D page.

## Details

- `pagesvd(X, opts?)` returns `{ U, S, V }` per page (the economy sizes by default, `fullMatrices: true` for the full ones) and drops the factor sets with `computeUv: false` to return only the singular values.

## Options

- `opts.computeUv` / `opts.compute_uv` — return only `S` when `false`.
- `opts.fullMatrices` — full-size `U` and `V` when `true`.
- `opts.pageOrder` — `'last'` (default) treats the final two axes as matrix rows and columns. Use `'first'` for arrays shaped `(rows, columns, ...batch)`.

## Examples

### Basic Examples

```ts
pagesvd(
  [
    [
      [3, 0],
      [0, 4],
    ],
  ],
  { computeUv: false }
); // => [[4, 3]]
```

## See Also

[`pageeig`](pageeig.md) is the eigenvalue family member, and [`svdBatched`](../s-2/svdBatched.md) the batched alias.
