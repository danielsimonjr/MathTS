# mapApply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/functional.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/functional.ts)

**Surfaces:** functions export

**Usage**

```ts
mapApply<Args extends readonly unknown[], R>(fn: (...args: Args) => R, list: readonly Args[]): R[]
```

**See Also:** [`blockMap`](../b-2/blockMap.md) · [`composeList`](../c-3/composeList.md) · [`foldList`](../f-1/foldList.md) · [`mapAt`](mapAt.md) · [`mapIndexed`](mapIndexed.md) · [`mapThread`](mapThread.md) · [`nest`](../n-1/nest.md) · [`nestList`](../n-1/nestList.md)
<!-- END GENERATED -->

Apply a function to each sublist as its argument list (Wolfram `MapApply`).

## Details

- `fn` — Function taking spread arguments.
- [`list`](../l-3/list.md) — List of argument lists.

## Examples

### Basic Examples

```ts
mapApply(Math.max, [
  [1, 5],
  [2, 3],
]); // => [5, 3]
```

## See Also

[`mapThread`](mapThread.md) zips instead.
