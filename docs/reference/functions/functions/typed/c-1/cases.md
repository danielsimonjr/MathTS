# cases

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/searching.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/searching.ts)

**Surfaces:** functions export

**Usage**

```ts
cases<T = unknown>(list: readonly T[], matcher: WolframMatcher<T>, level?: 1 | readonly [1], maxCount?: number): T[]
cases<T = unknown>(list: readonly T[], matcher: WolframMatcher<unknown>, level: WolframLevelSpec, maxCount?: number): unknown[]
cases<T = unknown>(list: readonly T[], matcher: WolframMatcher<never>, level?: WolframLevelSpec, maxCount?: number): unknown[]
```

**See Also:** [`countMatches`](../c-4/countMatches.md) · [`deleteCases`](../d-1/deleteCases.md) · [`firstCase`](../f-1/firstCase.md) · [`firstPosition`](../f-1/firstPosition.md) · [`position`](../p-3/position.md) · [`positionIndex`](../p-3/positionIndex.md) · [`positionLargest`](../p-3/positionLargest.md) · [`positionSmallest`](../p-3/positionSmallest.md)
<!-- END GENERATED -->

Elements of a list matching a pattern.

## Details

- [`list`](../l-3/list.md) — Input array.
- `pattern` — Value, wildcard, or predicate.

## Examples

### Basic Examples

```ts
cases([1, 2, 3], (x) => x > 1); // => [2, 3]
```

## See Also

[`selectFirst`](../s-1/selectFirst.md) and [`deleteCases`](../d-1/deleteCases.md).
