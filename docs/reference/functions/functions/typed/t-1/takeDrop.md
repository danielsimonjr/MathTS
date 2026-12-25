# takeDrop

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/slicing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/slicing.ts)

**Surfaces:** functions export

**Usage**

```ts
takeDrop<T>(list: readonly T[], spec: WolframTakeDropSpec): [T[], T[]]
```

**See Also:** [`lengthWhile`](../l-3/lengthWhile.md) · [`listPartition`](../l-3/listPartition.md) · [`listSplit`](../l-3/listSplit.md) · [`splitBy`](../s-2/splitBy.md) · [`subsequences`](../s-3/subsequences.md) · [`takeList`](takeList.md) · [`takeWhile`](takeWhile.md)
<!-- END GENERATED -->

Take the first `n` elements and the rest, as a pair (Wolfram `TakeDrop`).

## Details

- [`list`](../l-3/list.md) — Input array.
- `n` — Take count; negative counts take from the end.

## Examples

### Basic Examples

```ts
takeDrop([1, 2, 3], 1); // => [[1], [2, 3]]
```

## See Also

[`takeWhile`](takeWhile.md).
