# firstCase

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/searching.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/searching.ts)

**Surfaces:** functions export

**Usage**

```ts
firstCase<T = unknown, D = undefined>(list: readonly T[], matcher: WolframMatcher<T>, defaultValue?: D, level?: 1 | readonly [1]): T | D
firstCase<T = unknown, D = undefined>(list: readonly T[], matcher: WolframMatcher<unknown>, defaultValue: D, level: WolframLevelSpec): unknown | D
firstCase<T = unknown, D = undefined>(list: readonly T[], matcher: WolframMatcher<never>, defaultValue?: D, level?: WolframLevelSpec): unknown
```

**See Also:** [`cases`](../c-1/cases.md) · [`countMatches`](../c-4/countMatches.md) · [`deleteCases`](../d-1/deleteCases.md) · [`firstPosition`](firstPosition.md) · [`position`](../p-3/position.md) · [`positionIndex`](../p-3/positionIndex.md) · [`positionLargest`](../p-3/positionLargest.md) · [`positionSmallest`](../p-3/positionSmallest.md)
<!-- END GENERATED -->

First element matching a pattern.

## Details

- [`list`](../l-3/list.md) — Input array.
- `pattern` — Value, wildcard, or predicate.

## Examples

### Basic Examples

```ts
firstCase([1, 2, 3], (x) => x > 1); // => 2
```

## See Also

[[`cases`](../c-1/cases.md)](../c-1/cases.md).
