# mapThread

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/functional.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/functional.ts)

**Surfaces:** functions export

**Usage**

```ts
mapThread<R = unknown>(fn: (...args: unknown[]) => R, lists: readonly unknown[], level = 1): unknown
```

**See Also:** [`blockMap`](../b-2/blockMap.md) · [`composeList`](../c-3/composeList.md) · [`foldList`](../f-1/foldList.md) · [`mapApply`](mapApply.md) · [`mapAt`](mapAt.md) · [`mapIndexed`](mapIndexed.md) · [`nest`](../n-1/nest.md) · [`nestList`](../n-1/nestList.md)
<!-- END GENERATED -->

Map a function over the columns of a matrix (thread over lists).

## Details

- `fn` — Function over each column.
- `lists` — Matrix whose rows thread.

## Examples

### Basic Examples

```ts
mapThread(Math.min, [
  [1, 5],
  [2, 3],
]); // => [1, 3]
```

## See Also

[`mapApply`](mapApply.md).
