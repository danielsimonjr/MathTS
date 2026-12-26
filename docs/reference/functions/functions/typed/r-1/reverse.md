# reverse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/rows-mathcad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/rows-mathcad.ts)

**Surfaces:** functions export

**Usage**

```ts
reverse(a: SortableInput, axisOrOptions?: number | null | ReverseOptions): NestedValues<unknown>
```

**See Also:** [`csort`](../c-4/csort.md) · [`issorted`](../i-2/issorted.md) · [`issortedrows`](../i-2/issortedrows.md) · [`order`](../o/order.md) · [`rsort`](../r-2/rsort.md) · [`sortrows`](../s-2/sortrows.md)
<!-- END GENERATED -->

Reverse elements along one axis or all axes.

## Details

- The default axis `0` reverses a vector or the rows of a matrix. Axis `1` reverses the entries within each row. A null axis reverses all axes. The input stays unchanged.

## Examples

### Basic Examples

```ts
reverse([1, 2, 3]); // => [3, 2, 1]
```

### Scope

Compare swapping rows with swapping columns.

```ts
const table = [
  [1, 2],
  [3, 4],
];
reverse(table); // => [[3, 4], [1, 2]]
reverse(table, 1); // => [[2, 1], [4, 3]]
```

## See Also

[`flip`](../f-1/flip.md) handles N-D.
