# rsort

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/rows-mathcad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/rows-mathcad.ts)

**Surfaces:** functions export

**Usage**

```ts
rsort(a: SortableInput, n: number, options?: MathcadIndexOptions): unknown[][]
```

**See Also:** [`csort`](../c-4/csort.md) · [`issorted`](../i-2/issorted.md) · [`issortedrows`](../i-2/issortedrows.md) · [`order`](../o/order.md) · [`reverse`](../r-1/reverse.md) · [`sortrows`](../s-2/sortrows.md)
<!-- END GENERATED -->

Sort the rows of a matrix by a key row.

## Details

- `A` — Matrix.
- `dim` — Key row (0-based); the columns sort by its values.

## Examples

### Basic Examples

```ts
rsort(
  [
    [2, 1],
    [0, 3],
  ],
  0
); // => [[1, 2], [3, 0]]
```

## See Also

[[`csort`](../c-4/csort.md)](../c-4/csort.md) sorts columns.
