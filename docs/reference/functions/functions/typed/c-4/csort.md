# csort

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/rows-mathcad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/rows-mathcad.ts)

**Surfaces:** functions export

**Usage**

```ts
csort(a: SortableInput, n: number, options?: MathcadIndexOptions): unknown[][]
```

**See Also:** [`issorted`](../i-2/issorted.md) · [`issortedrows`](../i-2/issortedrows.md) · [`order`](../o/order.md) · [`reverse`](../r-1/reverse.md) · [`rsort`](../r-2/rsort.md) · [`sortrows`](../s-2/sortrows.md)
<!-- END GENERATED -->

Sort the columns of a matrix by a key column, MATLAB `sortcols`.

## Details

- `A` — Matrix.
- `dim` — Key column (0-based); the rows sort by its values.

## Examples

### Basic Examples

```ts
csort(
  [
    [2, 1],
    [0, 3],
  ],
  0
); // => [[0, 3], [2, 1]]
```

## See Also

[[`rsort`](../r-2/rsort.md)](../r-2/rsort.md) sorts rows, [[`sortrows`](../s-2/sortrows.md)](../s-2/sortrows.md) is the NumPy-spelled form.
