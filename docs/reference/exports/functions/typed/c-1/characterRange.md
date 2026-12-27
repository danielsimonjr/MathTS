# characterRange

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/sorting-text.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/sorting-text.ts)

**Surfaces:** functions export

**Usage**

```ts
characterRange(start: string | number, end: string | number): string[]
```

**See Also:** [`alphabeticSort`](../a-1/alphabeticSort.md) · [`characters`](characters.md) · [`findList`](../f-1/findList.md) · [`lexicographicSort`](../l-3/lexicographicSort.md) · [`numericalSort`](../n-2/numericalSort.md) · [`readList`](../r-1/readList.md) · [`reverseSort`](../r-1/reverseSort.md) · [`reverseSortBy`](../r-1/reverseSortBy.md)
<!-- END GENERATED -->

Characters from `a` to `b` inclusive.

## Details

- `a`, `b` — Endpoint characters.

## Examples

### Basic Examples

```ts
characterRange('a', 'c'); // => ['a', 'b', 'c']
```

## See Also

[`wolframRange`](../w-z/wolframRange.md) numbers a range.
