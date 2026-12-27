# thread

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/functional.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/functional.ts)

**Surfaces:** functions export

**Usage**

```ts
thread(lists: readonly unknown[]): unknown[]
thread<R = unknown>(fn: (...args: unknown[]) => R, args: readonly unknown[]): unknown
thread(fnOrLists: ((...args: unknown[]) => unknown) | readonly unknown[], args?: readonly unknown[]): unknown
```

**See Also:** [`blockMap`](../b-2/blockMap.md) · [`composeList`](../c-3/composeList.md) · [`foldList`](../f-1/foldList.md) · [`mapApply`](../m-1/mapApply.md) · [`mapAt`](../m-1/mapAt.md) · [`mapIndexed`](../m-1/mapIndexed.md) · [`mapThread`](../m-1/mapThread.md) · [`nest`](../n-1/nest.md)
<!-- END GENERATED -->

Transpose the top level of a list of lists (Wolfram `Thread`/`Transpose`).

## Details

- [`list`](../l-3/list.md) — Matrix to transpose.

## Examples

### Basic Examples

```ts
thread([
  [1, 2],
  [3, 4],
]); // => [[1, 3], [2, 4]]
```

## See Also

[`mapThread`](../m-1/mapThread.md).
