# chunkArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/strategies/chunk.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/strategies/chunk.ts)

**Surfaces:** package root

**Usage**

```ts
chunkArray<T>(data: T[], options?: ChunkOptions): ChunkResult<T[]>
```

**See Also:** [`calculateOptimalChunks`](calculateOptimalChunks.md) · [`chunkFloat64Array`](chunkFloat64Array.md) · [`mergeArrayChunks`](mergeArrayChunks.md) · [`mergeFloat64Chunks`](mergeFloat64Chunks.md) · [`partition2D`](partition2D.md) · [`partitionRange`](partitionRange.md)
<!-- END GENERATED -->

Divide an array into pieces and record their original positions.

## Details

A split makes shallow copies of the ranges. A single chunk can reuse the input itself. Use `chunkInfo` to locate the original indices of a result.

## Examples

### Basic Examples

```ts
const result = chunkArray([1, 2, 3, 4], { targetChunkSize: 2, maxChunks: 2 });
result.chunks; // => [[1,2],[3,4]]
result.chunkInfo[1].startIndex; // => 2
```
