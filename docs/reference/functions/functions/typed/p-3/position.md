# position

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/searching.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/searching.ts)

**Surfaces:** functions export

**Usage**

```ts
position<T = unknown>(list: readonly T[], matcher: WolframMatcher<T>, level?: WolframLevelSpec, maxCount?: number): number[][]
```

**See Also:** [`cases`](../c-1/cases.md) · [`countMatches`](../c-4/countMatches.md) · [`deleteCases`](../d-1/deleteCases.md) · [`firstCase`](../f-1/firstCase.md) · [`firstPosition`](../f-1/firstPosition.md) · [`positionIndex`](positionIndex.md) · [`positionLargest`](positionLargest.md) · [`positionSmallest`](positionSmallest.md)
<!-- END GENERATED -->

All position paths of the elements matching a value.

## Details

- `expr` — Nested array.
- `pattern` — Value, wildcard, or predicate.

## Examples

### Basic Examples

```ts
position([1, 2, 1], 1); // => [[0], [2]]
```

## See Also

[`firstPosition`](../f-1/firstPosition.md).
