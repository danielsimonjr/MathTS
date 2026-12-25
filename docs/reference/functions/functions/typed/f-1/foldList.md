# foldList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/functional.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/functional.ts)

**Surfaces:** functions export

**Usage**

```ts
foldList<T, A>(fn: (acc: A, value: T, index: number) => A, init: A, list: readonly T[]): A[]
foldList<T>(fn: (acc: T, value: T, index: number) => T, list: readonly T[]): T[]
foldList(fn: (acc: never, value: never, index: number) => unknown, initOrList: unknown, list?: unknown): unknown[]
```

**See Also:** [`blockMap`](../b-2/blockMap.md) · [`composeList`](../c-3/composeList.md) · [`mapApply`](../m-1/mapApply.md) · [`mapAt`](../m-1/mapAt.md) · [`mapIndexed`](../m-1/mapIndexed.md) · [`mapThread`](../m-1/mapThread.md) · [`nest`](../n-1/nest.md) · [`nestList`](../n-1/nestList.md)
<!-- END GENERATED -->

Running fold: the list of accumulated values, starting with `init` (Wolfram `FoldList`).

## Details

- `fn` — Binary accumulator `(acc, x) => next`.
- `init` — Initial accumulator.
- [`list`](../l-3/list.md) — Input array.

## Examples

### Basic Examples

```ts
foldList((a, x) => a + x, 0, [1, 2, 3]); // => [0, 1, 3, 6]
```

## See Also

[`composeList`](../c-3/composeList.md).
