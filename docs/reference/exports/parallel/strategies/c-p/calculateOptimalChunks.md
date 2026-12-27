# calculateOptimalChunks

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/strategies/chunk.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/strategies/chunk.ts)

**Surfaces:** package root

**Usage**

```ts
calculateOptimalChunks(totalElements: number, options?: ChunkOptions): number
```

**See Also:** [`chunkArray`](chunkArray.md) · [`chunkFloat64Array`](chunkFloat64Array.md) · [`mergeArrayChunks`](mergeArrayChunks.md) · [`mergeFloat64Chunks`](mergeFloat64Chunks.md) · [`partition2D`](partition2D.md) · [`partitionRange`](partitionRange.md)
<!-- END GENERATED -->

Estimate the number of chunks from size constraints.

## Details

A positive target rounds the required count up. Without a target, the minimum size determines how many full chunks fit. The count cannot exceed `maxChunks` or the number of elements.

## Examples

### Basic Examples

```ts
calculateOptimalChunks(10, { targetChunkSize: 4, maxChunks: 4 }); // => 3
calculateOptimalChunks(10, { minChunkSize: 4, maxChunks: 4 }); // => 2
calculateOptimalChunks(0); // => 0
```
