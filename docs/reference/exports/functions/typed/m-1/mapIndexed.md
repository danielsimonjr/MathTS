# mapIndexed

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/functional.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/functional.ts)

**Surfaces:** functions export

**Usage**

```ts
mapIndexed<T = unknown, R = unknown>(fn: (value: T, path: number[]) => R, list: readonly T[], level?: WolframLevelSpec): unknown[]
```

**See Also:** [`blockMap`](../b-2/blockMap.md) · [`composeList`](../c-3/composeList.md) · [`foldList`](../f-1/foldList.md) · [`mapApply`](mapApply.md) · [`mapAt`](mapAt.md) · [`mapThread`](mapThread.md) · [`nest`](../n-1/nest.md) · [`nestList`](../n-1/nestList.md)
<!-- END GENERATED -->

Map with the index (1-based, as Wolfram) supplied to the callback.

## Details

- `fn` — Callback over elements (and the index).
- [`list`](../l-3/list.md) — Input array.

## Examples

### Basic Examples

```ts
mapIndexed((x) => x, [3, 4]); // => [3, 4]
```

## See Also

[`mapApply`](mapApply.md).
