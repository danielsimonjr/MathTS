# lengthWhile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/slicing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/slicing.ts)

**Surfaces:** functions export

**Usage**

```ts
lengthWhile<T>(list: readonly T[], pred: (value: T, index: number) => boolean): number
```

**See Also:** [`listPartition`](listPartition.md) · [`listSplit`](listSplit.md) · [`splitBy`](../s-2/splitBy.md) · [`subsequences`](../s-3/subsequences.md) · [`takeDrop`](../t-1/takeDrop.md) · [`takeList`](../t-1/takeList.md) · [`takeWhile`](../t-1/takeWhile.md)
<!-- END GENERATED -->

Number of leading elements satisfying a predicate.

## Details

- [`list`](list.md) — Input array.
- `pred` — Predicate.

## Examples

### Basic Examples

```ts
lengthWhile([1, 2, 5], (x) => x < 2); // => 1
```

## See Also

[`takeWhile`](../t-1/takeWhile.md).
