# subsetMap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/functional.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/functional.ts)

**Surfaces:** functions export

**Usage**

```ts
subsetMap<T = unknown>(fn: (subset: unknown[]) => readonly unknown[], list: readonly T[], positions: WolframPositionSpec): unknown[]
```

**See Also:** [`blockMap`](../b-2/blockMap.md) · [`composeList`](../c-3/composeList.md) · [`foldList`](../f-1/foldList.md) · [`mapApply`](../m-1/mapApply.md) · [`mapAt`](../m-1/mapAt.md) · [`mapIndexed`](../m-1/mapIndexed.md) · [`mapThread`](../m-1/mapThread.md) · [`nest`](../n-1/nest.md)
<!-- END GENERATED -->

Apply a function to selected positions, using the selection as input.

## Details

- `fn` — Receives the selected elements and returns their new values.
- `expr` — Input array.
- `pos` — Positions (or paths) to replace.

## Examples

### Basic Examples

```ts
subsetMap((xs) => [9, 9], [1, 2, 3], [0, 2]); // => [9, 2, 9]
```

## See Also

[`mapAt`](../m-1/mapAt.md) maps one-to-one.
