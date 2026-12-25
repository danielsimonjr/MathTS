# deleteCases

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/searching.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/searching.ts)

**Surfaces:** functions export

**Usage**

```ts
deleteCases<T = unknown>(list: readonly T[], matcher: WolframMatcher<T>, level?: 1 | readonly [1], maxCount?: number): T[]
deleteCases<T = unknown>(list: readonly T[], matcher: WolframMatcher<unknown>, level: WolframLevelSpec, maxCount?: number): T[]
deleteCases<T = unknown>(list: readonly T[], matcher: WolframMatcher<never>, level?: WolframLevelSpec, maxCount?: number): T[]
```

**See Also:** [`cases`](../c-1/cases.md) · [`countMatches`](../c-4/countMatches.md) · [`firstCase`](../f-1/firstCase.md) · [`firstPosition`](../f-1/firstPosition.md) · [`position`](../p-3/position.md) · [`positionIndex`](../p-3/positionIndex.md) · [`positionLargest`](../p-3/positionLargest.md) · [`positionSmallest`](../p-3/positionSmallest.md)
<!-- END GENERATED -->

Remove elements matching a pattern.

## Details

- [`list`](../l-3/list.md) — Input array.
- `pattern` — Value, wildcard, or predicate.

## Examples

### Basic Examples

```ts
deleteCases([1, 2, 3], (x) => x > 2); // => [1, 2]
```

## See Also

[[`cases`](../c-1/cases.md)](../c-1/cases.md).
