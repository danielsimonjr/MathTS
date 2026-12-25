# splitBy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/slicing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/slicing.ts)

**Surfaces:** functions export

**Usage**

```ts
splitBy<T>(list: readonly T[], keyFn: (value: T, index: number) => unknown): T[][]
splitBy<T>(list: readonly T[], keyFns: readonly ((value: T, index: number) => unknown)[]): unknown[]
splitBy<T>(list: readonly T[], keyFn: ((value: T, index: number) => unknown) | readonly ((value: T, index: number) => unknown)[]): unknown[]
```

**See Also:** [`lengthWhile`](../l-3/lengthWhile.md) · [`listPartition`](../l-3/listPartition.md) · [`listSplit`](../l-3/listSplit.md) · [`subsequences`](../s-3/subsequences.md) · [`takeDrop`](../t-1/takeDrop.md) · [`takeList`](../t-1/takeList.md) · [`takeWhile`](../t-1/takeWhile.md)
<!-- END GENERATED -->

Split into runs of equal key values (Wolfram `SplitBy`).

## Details

- [`list`](../l-3/list.md) — Input array.
- `key` — Key function evaluated per element.

## Examples

### Basic Examples

```ts
splitBy([1, 2, 3], (x) => Math.floor(x / 2)); // => [[1], [2, 3]]
```

## See Also

[`listSplit`](../l-3/listSplit.md) compares values.
