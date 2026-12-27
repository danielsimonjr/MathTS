# listSplit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/slicing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/slicing.ts)

**Surfaces:** functions export

**Usage**

```ts
listSplit<T>(list: readonly T[], sameTest?: (prev: T, curr: T) => boolean): T[][]
```

**See Also:** [`lengthWhile`](lengthWhile.md) · [`listPartition`](listPartition.md) · [`splitBy`](../s-2/splitBy.md) · [`subsequences`](../s-3/subsequences.md) · [`takeDrop`](../t-1/takeDrop.md) · [`takeList`](../t-1/takeList.md) · [`takeWhile`](../t-1/takeWhile.md)
<!-- END GENERATED -->

Split into runs of equal adjacent elements, or by a binary predicate (Wolfram `Split`).

## Details

- [`list`](list.md) — Input array.
- `sameTest` — Optional `(prev, curr) => boolean`; defaults to structural equality.

## Examples

### Basic Examples

```ts
listSplit([1, 1, 2, 2]); // => [[1, 1], [2, 2]]
listSplit([1, 2, 3, 4]); // => [[1], [2], [3], [4]]
```

## See Also

[`splitBy`](../s-2/splitBy.md).
