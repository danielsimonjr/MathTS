# selectFirst

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/searching.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/searching.ts)

**Surfaces:** functions export

**Usage**

```ts
selectFirst<T, D = undefined>(list: readonly T[], pred: (value: T, index: number) => boolean, defaultValue?: D): T | D
```

**See Also:** [`cases`](../c-1/cases.md) · [`countMatches`](../c-4/countMatches.md) · [`deleteCases`](../d-1/deleteCases.md) · [`firstCase`](../f-1/firstCase.md) · [`firstPosition`](../f-1/firstPosition.md) · [`position`](../p-3/position.md) · [`positionIndex`](../p-3/positionIndex.md) · [`positionLargest`](../p-3/positionLargest.md)
<!-- END GENERATED -->

First element satisfying a predicate.

## Details

- [`list`](../l-3/list.md) — Input array.
- `pred` — Predicate.

## Examples

### Basic Examples

```ts
selectFirst([1, 2, 3], (x) => x > 1); // => 2
```

## See Also

[`firstCase`](../f-1/firstCase.md).
