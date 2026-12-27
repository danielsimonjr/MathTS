# pagepinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/array-products.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/array-products.ts)

**Surfaces:** functions export

**Usage**

```ts
pagepinv(X: PageArrayInput, options?: PageToleranceOptions): unknown
```

**See Also:** [`matvec`](../m/matvec.md) · [`multiDot`](../m/multiDot.md) · [`pagelsqminnorm`](pagelsqminnorm.md) · [`tensorinv`](../t-u/tensorinv.md) · [`tensorsolve`](../t-u/tensorsolve.md) · [`vecdot`](../v-w/vecdot.md) · [`vecmat`](../v-w/vecmat.md)
<!-- END GENERATED -->

Pseudoinverse of each 2-D page.

## Details

- `pagepinv(X, options?)` computes the Moore-Penrose pseudoinverse of each page of the last two axes; `tolerance` cuts the singular values per page.

## Options

- `options.tolerance` — per-page singular-value cutoff.
- `options.pageOrder` — `'last'` (default) treats the final two axes as matrix rows and columns. Use `'first'` for arrays shaped `(rows, columns, ...batch)`.

## Examples

### Basic Examples

```ts
pagepinv([
  [
    [2, 0],
    [0, 4],
  ],
])[0]; // => [[0.5, 0], [0, 0.25]]
```

## See Also

[`pagelsqminnorm`](pagelsqminnorm.md) solves with it, and [`pinvh`](pinvh.md) specializes to Hermitian pages.
