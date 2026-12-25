# sequenceSplit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/grouping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/grouping.ts)

**Surfaces:** functions export

**Usage**

```ts
sequenceSplit<T>(list: readonly T[], pattern: WolframSequencePattern<T>, maxParts?: number): T[][]
```

**See Also:** [`deleteDuplicatesBy`](../d-1/deleteDuplicatesBy.md) · [`gatherBy`](../g/gatherBy.md) · [`groupBy`](../g/groupBy.md) · [`listDeleteElements`](../l-3/listDeleteElements.md) · [`sequenceReplace`](sequenceReplace.md)
<!-- END GENERATED -->

Split a list into runs that each match a subsequence pattern.

## Details

- [`list`](../l-3/list.md) — Input array.
- `patterns` — One subsequence pattern, or a list of patterns; the runs cover the whole list.

## Examples

### Basic Examples

```ts
sequenceSplit([1, 2, 1, 2], [[1, 2]]); // => [[1, 2, 1, 2]]
```

## See Also

[`sequenceReplace`](sequenceReplace.md).
