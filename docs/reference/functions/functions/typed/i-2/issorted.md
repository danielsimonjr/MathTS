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

Whether a vector is sorted ascending.

## Details

- `a` — 1-D vector.

## Examples

### Basic Examples

```ts
issorted([1, 2, 3]); // => true
issorted([2, 1]); // => false
```

## See Also

[[`issortedrows`](issortedrows.md)](issortedrows.md) checks rows.
