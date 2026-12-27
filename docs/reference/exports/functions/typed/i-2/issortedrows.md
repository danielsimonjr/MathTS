# issortedrows

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/rows-mathcad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/rows-mathcad.ts)

**Surfaces:** functions export

**Usage**

```ts
issortedrows(a: SortableInput, columnOrOptions?: number | readonly number[] | NumericTypedArray | IssortedDirection | readonly IssortedDirection[] | IssortedrowsOptions, directionOrOptions?: IssortedDirection | readonly IssortedDirection[] | IssortedrowsOptions, options?: IssortedrowsOptions): boolean
```

**See Also:** [`csort`](../c-4/csort.md) · [`issorted`](issorted.md) · [`order`](../o/order.md) · [`reverse`](../r-1/reverse.md) · [`rsort`](../r-2/rsort.md) · [`sortrows`](../s-2/sortrows.md)
<!-- END GENERATED -->

Test whether rows are in lexicographic order.

## Details

- The first column decides the order by default. Ties pass to the next column, continuing from left to right.
- Supply a column number or a list of key columns to change the comparison. Columns count from one unless `zeroBased` is true.

## Examples

### Basic Examples

```ts
issortedrows([
  [1, 2],
  [2, 0],
]); // => true
```

### Options

Check the second column alone, first in ascending order and then in descending order.

```ts
const rows = [
  [1, 2],
  [2, 0],
];
issortedrows(rows, 2); // => false
issortedrows(rows, 2, 'descend'); // => true
```

## See Also

[`sortrows`](../s-2/sortrows.md).
