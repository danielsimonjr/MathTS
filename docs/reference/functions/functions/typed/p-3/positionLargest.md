# positionLargest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/searching.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/searching.ts)

**Surfaces:** functions export

**Usage**

```ts
positionLargest<T>(list: readonly T[], n?: number | UpToSpec, compare?: (a: T, b: T) => number): number[]
```

**See Also:** [`cases`](../c-1/cases.md) · [`countMatches`](../c-4/countMatches.md) · [`deleteCases`](../d-1/deleteCases.md) · [`firstCase`](../f-1/firstCase.md) · [`firstPosition`](../f-1/firstPosition.md) · [`position`](position.md) · [`positionIndex`](positionIndex.md) · [`positionSmallest`](positionSmallest.md)
<!-- END GENERATED -->

Positions of the largest elements.

## Details

- [`list`](../l-3/list.md) — Input array.

## Examples

### Basic Examples

```ts
positionLargest([1, 3, 2]); // => [1]
```

## See Also

[`positionSmallest`](positionSmallest.md).
