# subsetCases

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/subset-patterns.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/subset-patterns.ts)

**Surfaces:** functions export

**Usage**

```ts
subsetCases<T>(list: readonly T[], pattern: readonly ListPattern[], options?: SubsetSearchOptions): T[][]
```

**See Also:** [`subsetCount`](subsetCount.md) · [`subsetPosition`](subsetPosition.md) · [`subsetReplace`](subsetReplace.md)
<!-- END GENERATED -->

Sublists matching a pattern (Wolfram `SequenceCases` shape).

## Details

- [`list`](../l-3/list.md) — Input array.
- `pattern` — Pattern (array pattern or wildcards).

## Examples

### Basic Examples

```ts
subsetCases([1, 2, 3], [blankSequence('x')]); // => [[1], [2], [3]]
subsetCases([1, 2, 3], [1, 2]); // => [[1, 2]]
```

## See Also

[`subsetPosition`](subsetPosition.md).
