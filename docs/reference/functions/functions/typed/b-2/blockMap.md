# blockMap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/functional.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/functional.ts)

**Surfaces:** functions export

**Usage**

```ts
blockMap<T, R>(fn: (block: T[], index: number) => R, list: readonly T[], n: number | UpToSpec, d?: number): R[]
blockMap<R = unknown>(fn: (block: unknown, index: number) => R, list: readonly unknown[], n: readonly (number | UpToSpec)[], d?: number | readonly number[]): unknown[]
blockMap(fn: (block: never, index: number) => unknown, list: readonly unknown[], n: number | UpToSpec | readonly (number | UpToSpec)[], d?: number | readonly number[]): unknown[]
```

**See Also:** [`composeList`](../c-3/composeList.md) · [`foldList`](../f-1/foldList.md) · [`mapApply`](../m-1/mapApply.md) · [`mapAt`](../m-1/mapAt.md) · [`mapIndexed`](../m-1/mapIndexed.md) · [`mapThread`](../m-1/mapThread.md) · [`nest`](../n-1/nest.md) · [`nestList`](../n-1/nestList.md)
<!-- END GENERATED -->

Map a function over fixed-size blocks of a list.

## Details

- `fn` — Called with each block (and its index).
- [`list`](../l-3/list.md) — Input array.
- `size` — Block size.

## Examples

### Basic Examples

```ts
blockMap((x, i) => x, [[1], [2]], 1); // => [[[1]], [[2]]]
```

## See Also

[`listPartition`](../l-3/listPartition.md).
