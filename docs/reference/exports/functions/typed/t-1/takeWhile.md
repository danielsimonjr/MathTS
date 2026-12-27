# takeWhile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/slicing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/slicing.ts)

**Surfaces:** functions export

**Usage**

```ts
takeWhile<T>(list: readonly T[], pred: (value: T, index: number) => boolean): T[]
```

**See Also:** [`lengthWhile`](../l-3/lengthWhile.md) · [`listPartition`](../l-3/listPartition.md) · [`listSplit`](../l-3/listSplit.md) · [`splitBy`](../s-2/splitBy.md) · [`subsequences`](../s-3/subsequences.md) · [`takeDrop`](takeDrop.md) · [`takeList`](takeList.md)
<!-- END GENERATED -->

Leading elements while a predicate holds (Wolfram `TakeWhile`).

## Details

- [`list`](../l-3/list.md) — Input array.
- `pred` — Predicate.

## Examples

### Basic Examples

```ts
takeWhile([1, 2, 5], (x) => x < 2); // => [1]
```

## See Also

[`lengthWhile`](../l-3/lengthWhile.md) counts instead.
