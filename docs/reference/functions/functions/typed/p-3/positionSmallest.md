# positionSmallest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/searching.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/searching.ts)

**Surfaces:** functions export

**Usage**

```ts
positionSmallest<T>(list: readonly T[], n?: number | UpToSpec, compare?: (a: T, b: T) => number): number[]
```

**See Also:** [`cases`](../c-1/cases.md) · [`countMatches`](../c-4/countMatches.md) · [`deleteCases`](../d-1/deleteCases.md) · [`firstCase`](../f-1/firstCase.md) · [`firstPosition`](../f-1/firstPosition.md) · [`position`](position.md) · [`positionIndex`](positionIndex.md) · [`positionLargest`](positionLargest.md)
<!-- END GENERATED -->

Positions of the smallest elements.

## Details

- [`list`](../l-3/list.md) — Input array.

## Examples

### Basic Examples

```ts
positionSmallest([3, 1, 2]); // => [1]
```

## See Also

[`positionLargest`](positionLargest.md).
