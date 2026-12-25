# listDeleteElements

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/grouping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/grouping.ts)

**Surfaces:** functions export

**Usage**

```ts
listDeleteElements<T>(list: readonly T[], elements: readonly unknown[] | ReadonlyMap<unknown, number>, maxPerElement?: number): T[]
```

**See Also:** [`deleteDuplicatesBy`](../d-1/deleteDuplicatesBy.md) · [`gatherBy`](../g/gatherBy.md) · [`groupBy`](../g/groupBy.md) · [`sequenceReplace`](../s-1/sequenceReplace.md) · [`sequenceSplit`](../s-1/sequenceSplit.md)
<!-- END GENERATED -->

Delete elements equal to given values (Wolfram `DeleteElements`).

## Details

- [`list`](list.md) — Input array.
- `values` — Element values to remove, wherever they occur.

## Examples

### Basic Examples

```ts
listDeleteElements([1, 2, 3], [2]); // => [1, 3]
```

## See Also

[`deleteAt`](../d-1/deleteAt.md) removes by position.
