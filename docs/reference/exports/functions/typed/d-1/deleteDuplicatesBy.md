# deleteDuplicatesBy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/grouping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/grouping.ts)

**Surfaces:** functions export

**Usage**

```ts
deleteDuplicatesBy<T>(list: readonly T[], keyFn: (value: T, index: number) => unknown): T[]
```

**See Also:** [`gatherBy`](../g/gatherBy.md) · [`groupBy`](../g/groupBy.md) · [`listDeleteElements`](../l-3/listDeleteElements.md) · [`sequenceReplace`](../s-1/sequenceReplace.md) · [`sequenceSplit`](../s-1/sequenceSplit.md)
<!-- END GENERATED -->

Drop elements whose key repeats (Wolfram `DeleteDuplicatesBy`).

## Details

- [`list`](../l-3/list.md) — Input array.
- `key` — Key function.

## Examples

### Basic Examples

```ts
deleteDuplicatesBy([1, 1, 2], (x) => x); // => [1, 2]
```

## See Also

[`uniqueValues`](../u-v/uniqueValues.md) sorts.
