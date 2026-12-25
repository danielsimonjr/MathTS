# takeList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/slicing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/slicing.ts)

**Surfaces:** functions export

**Usage**

```ts
takeList<T>(list: readonly T[], specs: readonly WolframTakeSpec[]): T[][]
```

**See Also:** [`lengthWhile`](../l-3/lengthWhile.md) · [`listPartition`](../l-3/listPartition.md) · [`listSplit`](../l-3/listSplit.md) · [`splitBy`](../s-2/splitBy.md) · [`subsequences`](../s-3/subsequences.md) · [`takeDrop`](takeDrop.md) · [`takeWhile`](takeWhile.md)
<!-- END GENERATED -->

Consecutive takes of given lengths (Wolfram `TakeList`).

## Details

- [`list`](../l-3/list.md) — Input array.
- `lengths` — One length per take, consumed in order.

## Examples

### Basic Examples

```ts
takeList([1, 2, 3], [1, 1]); // => [[1], [2]]
```

## See Also

[`takeDrop`](takeDrop.md).
