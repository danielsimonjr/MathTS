# groupBy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/grouping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/grouping.ts)

**Surfaces:** functions export

**Usage**

```ts
groupBy<T, K>(list: readonly T[], keyFn: (value: T, index: number) => K): Map<K, T[]>
groupBy<T, K, R>(list: readonly T[], keyFn: (value: T, index: number) => K, reducer: (group: T[], key: K) => R): Map<K, R>
groupBy<T, K, R = T[]>(list: readonly T[], keyFn: (value: T, index: number) => K, reducer?: (group: T[], key: K) => R): Map<K, T[] | R>
```

**See Also:** [`deleteDuplicatesBy`](../d-1/deleteDuplicatesBy.md) · [`gatherBy`](gatherBy.md) · [`listDeleteElements`](../l-3/listDeleteElements.md) · [`sequenceReplace`](../s-1/sequenceReplace.md) · [`sequenceSplit`](../s-1/sequenceSplit.md)
<!-- END GENERATED -->

Group elements by key into a `Map` (Wolfram `GroupBy`).

## Details

- [`list`](../l-3/list.md) — Input array.
- `key` — Key function.
- Returns a `Map` from key to the group elements.

## Examples

### Basic Examples

```ts
groupBy(['a', 'b'], (x) => x).size; // => 2
```

## See Also

[`gatherBy`](gatherBy.md) returns arrays.
