# partition2D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/strategies/chunk.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/strategies/chunk.ts)

**Surfaces:** package root

**Usage**

```ts
partition2D(rows: number, cols: number, options?: ChunkOptions): Array<[number, number, number, number]>
```

**See Also:** [`calculateOptimalChunks`](calculateOptimalChunks.md) · [`chunkArray`](chunkArray.md) · [`chunkFloat64Array`](chunkFloat64Array.md) · [`mergeArrayChunks`](mergeArrayChunks.md) · [`mergeFloat64Chunks`](mergeFloat64Chunks.md) · [`partitionRange`](partitionRange.md)
<!-- END GENERATED -->

Partitions a row-major matrix into row bands.

## Details

- Returns `[rowStart, rowEnd, 0, cols]` tuples — one per row band, always the full column width.
- The bands come from [`partitionRange`](partitionRange.md) on `rows`, so the option surface and the even plan are the range partitioner's: the first `rows % numChunks` bands take one extra row.
- Partitioning goes by rows only, because row-major data is read in row order; the plan does not split columns. Column tiles are the caller's composition of [`partitionRange`](partitionRange.md) on both axes.

## Examples

### Basic Examples

```ts
partition2D(5, 4, { minChunkSize: 2, maxChunks: 3 }); // => [[0, 3, 0, 4], [3, 5, 0, 4]]
```

## See Also

[`partitionRange`](partitionRange.md) partitions one axis, and [`chunkArray`](chunkArray.md) materializes ranges of generic data.
