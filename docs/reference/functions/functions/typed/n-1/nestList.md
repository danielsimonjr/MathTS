# nestList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/functional.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/functional.ts)

**Surfaces:** functions export

**Usage**

```ts
nestList<T>(fn: (value: T, step: number) => T, expr: T, n: number): T[]
```

**See Also:** [`blockMap`](../b-2/blockMap.md) · [`composeList`](../c-3/composeList.md) · [`foldList`](../f-1/foldList.md) · [`mapApply`](../m-1/mapApply.md) · [`mapAt`](../m-1/mapAt.md) · [`mapIndexed`](../m-1/mapIndexed.md) · [`mapThread`](../m-1/mapThread.md) · [`nest`](nest.md)
<!-- END GENERATED -->

The list of values produced by applying a function `n` times, starting with the initial value.

## Details

- `fn` — Function to iterate.
- [`value`](../../../core/types/s-v/value.md) — Initial value.
- `n` — Iteration count.

## Examples

### Basic Examples

```ts
nestList((x) => x * 2, 1, 3); // => [1, 2, 4, 8]
```

## See Also

[`composeList`](../c-3/composeList.md) for distinct functions.
