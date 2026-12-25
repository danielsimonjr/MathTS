# firstPosition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/searching.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/searching.ts)

**Surfaces:** functions export

**Usage**

```ts
firstPosition<T = unknown, D = undefined>(list: readonly T[], matcher: WolframMatcher<T>, defaultValue?: D, level?: WolframLevelSpec): number[] | D
```

**See Also:** [`cases`](../c-1/cases.md) · [`countMatches`](../c-4/countMatches.md) · [`deleteCases`](../d-1/deleteCases.md) · [`firstCase`](firstCase.md) · [`position`](../p-3/position.md) · [`positionIndex`](../p-3/positionIndex.md) · [`positionLargest`](../p-3/positionLargest.md) · [`positionSmallest`](../p-3/positionSmallest.md)
<!-- END GENERATED -->

Path of the first element matching a value.

## Details

- `expr` — Nested array.
- `pattern` — Value to find.
- Returns the position path.

## Examples

### Basic Examples

```ts
firstPosition([1, 2, 3], 2); // => [1]
```

## See Also

[[`position`](../p-3/position.md)](../p-3/position.md).
