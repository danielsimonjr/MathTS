# pagelsqminnorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/array-products.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/array-products.ts)

**Surfaces:** functions export

**Usage**

```ts
pagelsqminnorm(A: PageArrayInput, B: PageArrayInput, options?: PageToleranceOptions): unknown
```

**See Also:** [`matvec`](../m/matvec.md) · [`multiDot`](../m/multiDot.md) · [`pagepinv`](pagepinv.md) · [`tensorinv`](../t-u/tensorinv.md) · [`tensorsolve`](../t-u/tensorsolve.md) · [`vecdot`](../v-w/vecdot.md) · [`vecmat`](../v-w/vecmat.md)
<!-- END GENERATED -->

Minimum-norm least-squares solve per page.

## Details

- `pagelsqminnorm(A, B, options?)` solves the minimum-norm least-squares page `A[p]·x = B[p]` through the pseudoinverse of each page, with the batch broadcast like the other page functions and an optional singular-value `tolerance`.

## Options

- `options.tolerance` — pseudoinverse singular-value cutoff.
- `options.pageOrder` — `'last'` (default) treats the final two axes as matrix rows and columns. Use `'first'` for arrays shaped `(rows, columns, ...batch)`.

## Examples

### Basic Examples

```ts
pagelsqminnorm(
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

[`pagepinv`](pagepinv.md) exposes the pseudoinverse, and [`lsqminnorm`](../l/lsqminnorm.md) is the single-page entry.
