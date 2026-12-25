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

Reverse a 1-D array.

## Details

- `a` — 1-D array.

## Examples

### Basic Examples

```ts
reverse([1, 2, 3]); // => [3, 2, 1]
```

## See Also

[[`flip`](../f-1/flip.md)](../f-1/flip.md) handles N-D.
