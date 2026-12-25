# composeList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/functional.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/functional.ts)

**Surfaces:** functions export

**Usage**

```ts
composeList<T = unknown>(fns: readonly ((value: T, index: number) => T)[], x: T): T[]
```

**See Also:** [`blockMap`](../b-2/blockMap.md) · [`foldList`](../f-1/foldList.md) · [`mapApply`](../m-1/mapApply.md) · [`mapAt`](../m-1/mapAt.md) · [`mapIndexed`](../m-1/mapIndexed.md) · [`mapThread`](../m-1/mapThread.md) · [`nest`](../n-1/nest.md) · [`nestList`](../n-1/nestList.md)
<!-- END GENERATED -->

Compose a list of functions left to right over a value, collecting each stage.

## Details

- `fns` — Functions applied in order.
- [`value`](../../../core/types/t-v/value.md) — Initial value.

## Examples

### Basic Examples

```ts
composeList([(x) => x + 1, (x) => x * 2], 5); // => [5, 6, 12]
```

## See Also

[`nestList`](../n-1/nestList.md) re-applies one function.
