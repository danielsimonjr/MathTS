# listPartition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/slicing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/slicing.ts)

**Surfaces:** functions export

**Usage**

```ts
listPartition<T, P = T>(list: readonly T[], n: number | UpToSpec, d?: number, options?: WolframPartitionOptions<P>): (T | P)[][]
```

**See Also:** [`lengthWhile`](lengthWhile.md) · [`listSplit`](listSplit.md) · [`splitBy`](../s-2/splitBy.md) · [`subsequences`](../s-3/subsequences.md) · [`takeDrop`](../t-1/takeDrop.md) · [`takeList`](../t-1/takeList.md) · [`takeWhile`](../t-1/takeWhile.md)
<!-- END GENERATED -->

Split a list into consecutive blocks of given lengths (Wolfram `TakeList` shape).

## Details

- [`list`](list.md) — Input array.
- `lengths` — Block length list.

## Examples

### Basic Examples

```ts
listPartition([1, 2, 3, 4], 2); // => [[1, 2], [3, 4]]
```

## See Also

[`takeList`](../t-1/takeList.md) takes from the front.
