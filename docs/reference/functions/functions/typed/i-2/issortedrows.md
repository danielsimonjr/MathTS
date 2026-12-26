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

Whether the rows of a matrix are sorted lexicographically ascending.

## Details

- `A` — Matrix.

## Examples

### Basic Examples

```ts
issortedrows([
  [1, 2],
  [2, 0],
]); // => true
```

## See Also

[`sortrows`](../s-2/sortrows.md).
