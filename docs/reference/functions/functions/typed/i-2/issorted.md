# issorted

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/rows-mathcad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/rows-mathcad.ts)

**Surfaces:** functions export

**Usage**

```ts
issorted(a: SortableInput, directionOrAxis?: IssortedDirection | number | IssortedOptions, directionOrOptions?: IssortedDirection | IssortedOptions): boolean
```

**See Also:** [`csort`](../c-4/csort.md) · [`issortedrows`](issortedrows.md) · [`order`](../o/order.md) · [`reverse`](../r-1/reverse.md) · [`rsort`](../r-2/rsort.md) · [`sortrows`](../s-2/sortrows.md)
<!-- END GENERATED -->

Test whether every slice along an axis is sorted.

## Details

- The default is ascending order with ties allowed. For a matrix the default axis `0` checks each column, and axis `1` checks each row.
- Use `'descend'` for decreasing order or `'monotonic'` to allow either direction. Prefix the direction with `strict` to reject ties.

## Examples

### Basic Examples

```ts
issorted([1, 2, 3]); // => true
issorted([2, 1]); // => false
```

### Options

Require a strict increase or check a particular axis.

```ts
issorted([1, 1], 'strictascend'); // => false
const rows = [
  [1, 2],
  [0, 3],
];
issorted(rows); // => false
issorted(rows, 1); // => true
```

## See Also

[`issortedrows`](issortedrows.md) checks rows.
