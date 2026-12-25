# lexsort

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/sort.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/sort.ts)

**Surfaces:** functions export

**Usage**

```ts
lexsort(keys: SortableInput, axisOrOptions?: number | LexsortOptions): NestedValues<number>
```

**See Also:** [`partitionArray`](../p-1/partitionArray.md) · [`sortArray`](../s-2/sortArray.md)
<!-- END GENERATED -->

Indirect lexicographic sort over key rows (`numpy.lexsort`).

## Details

- `keys` — Key sequences; the last key is primary.
- The result is the index permutation of the sort.

## Examples

### Basic Examples

```ts
lexsort([
  [1, 2],
  [1, 0],
]); // => [1, 0]
```

## See Also

[[`order`](../o/order.md)](../o/order.md) sorts one key.
