# subsequences

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/slicing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/slicing.ts)

**Surfaces:** functions export

**Usage**

```ts
subsequences<T>(list: readonly T[], spec?: WolframSubsequenceSpec): T[][]
```

**See Also:** [`lengthWhile`](../l-3/lengthWhile.md) · [`listPartition`](../l-3/listPartition.md) · [`listSplit`](../l-3/listSplit.md) · [`splitBy`](../s-2/splitBy.md) · [`takeDrop`](../t-1/takeDrop.md) · [`takeList`](../t-1/takeList.md) · [`takeWhile`](../t-1/takeWhile.md)
<!-- END GENERATED -->

All contiguous subsequences within the length bounds (Wolfram `Subsequences`).

## Details

- [`list`](../l-3/list.md) — Input array.
- `spec` — Optional length or `{ n, k }` bounds.

## Examples

### Basic Examples

```ts
subsequences([1, 2]); // => [[], [1], [2], [1, 2]]
```

## See Also

[`takeDrop`](../t-1/takeDrop.md).
