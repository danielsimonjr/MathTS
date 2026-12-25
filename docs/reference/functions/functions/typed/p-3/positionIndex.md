# positionIndex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/searching.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/searching.ts)

**Surfaces:** functions export

**Usage**

```ts
positionIndex<T>(list: readonly T[]): Map<T, number[]>
```

**See Also:** [`cases`](../c-1/cases.md) · [`countMatches`](../c-4/countMatches.md) · [`deleteCases`](../d-1/deleteCases.md) · [`firstCase`](../f-1/firstCase.md) · [`firstPosition`](../f-1/firstPosition.md) · [`position`](position.md) · [`positionLargest`](positionLargest.md) · [`positionSmallest`](positionSmallest.md)
<!-- END GENERATED -->

Map of values to their positions (Wolfram `PositionIndex`).

## Details

- `expr` — Nested array.
- `pattern` — Value to index.
- Returns a `Map` from value to position list.

## Examples

### Basic Examples

```ts
positionIndex([1, 2, 1], 1).size; // => 2
Array.from(positionIndex([1, 2, 1], 1).get(1)); // => [0, 2]
```

## See Also

[[`position`](position.md)](position.md).
