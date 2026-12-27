# scan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/functional.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/functional.ts)

**Surfaces:** functions export

**Usage**

```ts
scan<T = unknown>(fn: (value: T, index: number) => unknown, list: readonly T[]): void
scan<T = unknown>(fn: (value: unknown, index: number) => unknown, list: readonly T[], level: WolframLevelSpec): void
scan(fn: (value: never, index: number) => unknown, list: readonly unknown[], level?: WolframLevelSpec): void
```

**See Also:** [`blockMap`](../b-2/blockMap.md) · [`composeList`](../c-3/composeList.md) · [`foldList`](../f-1/foldList.md) · [`mapApply`](../m-1/mapApply.md) · [`mapAt`](../m-1/mapAt.md) · [`mapIndexed`](../m-1/mapIndexed.md) · [`mapThread`](../m-1/mapThread.md) · [`nest`](../n-1/nest.md)
<!-- END GENERATED -->

Apply a function to every element for its effect, returning undefined.

## Details

- `fn` — Function applied for side effects.
- [`list`](../l-3/list.md) — Input array.

## Examples

### Basic Examples

```ts
scan((x) => x, [1, 2]); // => undefined
```

## See Also

[`mapIndexed`](../m-1/mapIndexed.md) returns values instead.
