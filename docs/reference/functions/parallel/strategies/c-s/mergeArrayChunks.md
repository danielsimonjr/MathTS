# mergeArrayChunks

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/strategies/chunk.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/strategies/chunk.ts)

**Surfaces:** package root

**Usage**

```ts
mergeArrayChunks<T>(chunks: T[][]): T[]
```

**See Also:** [`calculateOptimalChunks`](calculateOptimalChunks.md) · [`chunkArray`](chunkArray.md) · [`chunkFloat64Array`](chunkFloat64Array.md) · [`mergeFloat64Chunks`](mergeFloat64Chunks.md) · [`partition2D`](partition2D.md) · [`partitionRange`](partitionRange.md)
<!-- END GENERATED -->

Joins generic array chunks back into one array.

## Details

- Two or more chunks join with `flat`; a single chunk returns that chunk unchanged (same reference); zero chunks give an empty result.
- Round-trips [`chunkArray`](chunkArray.md), and skips the copy that [`mergeFloat64Chunks`](mergeFloat64Chunks.md) always makes when it holds two or more chunks.

## Examples

### Basic Examples

```ts
mergeArrayChunks([[1], [2, 3]]); // => [1, 2, 3]
mergeArrayChunks([]); // => []
```

## See Also

[`chunkArray`](chunkArray.md) is the inverse, and [`mergeFloat64Chunks`](mergeFloat64Chunks.md) merges `Float64Array` chunks into a new buffer.
