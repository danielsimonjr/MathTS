# subsetPosition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/subset-patterns.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/subset-patterns.ts)

**Surfaces:** functions export

**Usage**

```ts
subsetPosition(list: readonly unknown[], pattern: readonly ListPattern[], options?: SubsetSearchOptions): number[][]
```

**See Also:** [`subsetCases`](subsetCases.md) · [`subsetCount`](subsetCount.md) · [`subsetReplace`](subsetReplace.md)
<!-- END GENERATED -->

Start positions of subsequence matches.

## Details

- [`list`](../l-3/list.md) — Input array.
- `pattern` — Subsequence pattern.

## Examples

### Basic Examples

```ts
subsetPosition([1, 2], [1]); // => [[0]]
```

## See Also

[`subsetCases`](subsetCases.md).
