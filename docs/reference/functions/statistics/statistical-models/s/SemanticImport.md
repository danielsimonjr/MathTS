# SemanticImport

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
SemanticImport(text: string, opts?: SemanticImportOptions): SemanticImportResult
```

**See Also:** [`CoordinateBoundingBox`](../a-c/CoordinateBoundingBox.md) · [`CoordinateBounds`](../a-c/CoordinateBounds.md) · [`CountDistinct`](../a-c/CountDistinct.md) · [`CountDistinctBy`](../a-c/CountDistinctBy.md) · [`FindKClique`](../f/FindKClique.md) · [`GrowCutComponents`](../g-k/GrowCutComponents.md) · [`LongestCommonSubsequence`](../l/LongestCommonSubsequence.md) · [`MaximalBy`](../m-o/MaximalBy.md)
<!-- END GENERATED -->

Delimited text import with inferred column types.

## Details

- `SemanticImport(text, opts?)` parses a delimited or whitespace-separated table (the delimiter inferred, `opts.delimiter`, `opts.header` force it) and returns `{ columns, types, rows, records }`: the column names (the header row or generated ones), the inferred type per column (`'number'`, `'string'`, ...), the data rows and the record objects per row.

## Examples

### Basic Examples

```ts
const r = SemanticImport('a,b\n1,2');
[r.columns, r.types.a]; // => [['a', 'b'], 'number']
```

## See Also

[`TakeLargest`](../t-x/TakeLargest.md) and the selectors of this file operate on the imported columns.
