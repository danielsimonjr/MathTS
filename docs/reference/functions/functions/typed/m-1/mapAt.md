# mapAt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/functional.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/functional.ts)

**Surfaces:** functions export

**Usage**

```ts
mapAt<T = unknown>(fn: (value: unknown, index: number) => unknown, list: readonly T[], pos: WolframPositionSpec): unknown[]
```

**See Also:** [`blockMap`](../b-2/blockMap.md) · [`composeList`](../c-3/composeList.md) · [`foldList`](../f-1/foldList.md) · [`mapApply`](mapApply.md) · [`mapIndexed`](mapIndexed.md) · [`mapThread`](mapThread.md) · [`nest`](../n-1/nest.md) · [`nestList`](../n-1/nestList.md)
<!-- END GENERATED -->

Map a function at selected positions only.

## Details

- `fn` — Function applied at the positions.
- `expr` — Input array.
- `pos` — Positions (or position paths) to map.

## Examples

### Basic Examples

```ts
mapAt((x) => x * 2, [1, 2], [1]); // => [1, 4]
```

## See Also

[`replacePart`](../r-1/replacePart.md).
