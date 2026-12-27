# sortrows

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/rows-mathcad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/rows-mathcad.ts)

**Surfaces:** functions export

**Usage**

```ts
sortrows(a: SortableInput, columnOrOptions?: number | readonly number[] | NumericTypedArray | ArraySortDirection | readonly ArraySortDirection[] | SortrowsOptions, directionOrOptions?: ArraySortDirection | readonly ArraySortDirection[] | SortrowsOptions, options?: SortrowsOptions): unknown[][] | SortrowsResult
```

**See Also:** [`csort`](../c-4/csort.md) · [`issorted`](../i-2/issorted.md) · [`issortedrows`](../i-2/issortedrows.md) · [`order`](../o/order.md) · [`reverse`](../r-1/reverse.md) · [`rsort`](../r-2/rsort.md)
<!-- END GENERATED -->

Sort the rows of a matrix lexicographically by one or more columns.

## Details

- `A` — Matrix.
- `columns` — Sort keys (columns), with a per-key order.

## Examples

### Basic Examples

```ts
sortrows([
  [2, 1],
  [1, 3],
]); // => [[1, 3], [2, 1]]
```

## See Also

[`csort`](../c-4/csort.md) and [`rsort`](../r-2/rsort.md) sort one axis.
