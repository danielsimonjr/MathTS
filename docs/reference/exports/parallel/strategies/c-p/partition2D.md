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

Partition a rectangular array into horizontal strips.

## Details

Each tuple gives the first row, exclusive row end, first column and exclusive column end. The size options count rows. Each strip spans every column.

## Examples

### Basic Examples

```ts
partition2D(5, 3, { targetChunkSize: 3, maxChunks: 2 }); // => [[0,3,0,3],[3,5,0,3]]
partition2D(2, 4, { maxChunks: 1 }); // => [[0,2,0,4]]
```
