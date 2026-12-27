# nest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/functional.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/functional.ts)

**Surfaces:** functions export

**Usage**

```ts
nest<T>(fn: (value: T, step: number) => T, expr: T, n: number): T
```

**See Also:** [`blockMap`](../b-2/blockMap.md) · [`composeList`](../c-3/composeList.md) · [`foldList`](../f-1/foldList.md) · [`mapApply`](../m-1/mapApply.md) · [`mapAt`](../m-1/mapAt.md) · [`mapIndexed`](../m-1/mapIndexed.md) · [`mapThread`](../m-1/mapThread.md) · [`nestList`](nestList.md)
<!-- END GENERATED -->

Apply a function `n` times to a value.

## Details

- `fn` — Function to iterate.
- [`value`](../../../core/types/s-v/value.md) — Initial value.
- `n` — Iteration count.

## Examples

### Basic Examples

```ts
nest((x) => x * 2, 1, 3); // => 8
```

## See Also

[`nestList`](nestList.md) records each stage.
