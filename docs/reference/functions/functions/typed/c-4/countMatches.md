# countMatches

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/searching.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/searching.ts)

**Surfaces:** functions export

**Usage**

```ts
countMatches<T = unknown>(list: readonly T[], matcher: WolframMatcher<T>): number
countMatches<T = unknown>(list: readonly T[], matcher: WolframMatcher<unknown>, level: WolframLevelSpec): number
countMatches<T = unknown>(list: readonly T[], matcher: WolframMatcher<never>, level?: WolframLevelSpec): number
```

**See Also:** [`cases`](../c-1/cases.md) · [`deleteCases`](../d-1/deleteCases.md) · [`firstCase`](../f-1/firstCase.md) · [`firstPosition`](../f-1/firstPosition.md) · [`position`](../p-3/position.md) · [`positionIndex`](../p-3/positionIndex.md) · [`positionLargest`](../p-3/positionLargest.md) · [`positionSmallest`](../p-3/positionSmallest.md)
<!-- END GENERATED -->

Number of elements matching a pattern.

## Details

- [`list`](../l-3/list.md) — Input array.
- `pattern` — Value, wildcard, or predicate.

## Examples

### Basic Examples

```ts
countMatches([1, 2], (x) => x > 1); // => 1
```

## See Also

[[`cases`](../c-1/cases.md)](../c-1/cases.md).
