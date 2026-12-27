# partitionRange

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/strategies/chunk.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/strategies/chunk.ts)

**Surfaces:** package root

**Usage**

```ts
partitionRange(start: number, end: number, options?: ChunkOptions): Array<[number, number]>
```

**See Also:** [`calculateOptimalChunks`](calculateOptimalChunks.md) · [`chunkArray`](chunkArray.md) · [`chunkFloat64Array`](chunkFloat64Array.md) · [`mergeArrayChunks`](mergeArrayChunks.md) · [`mergeFloat64Chunks`](mergeFloat64Chunks.md) · [`partition2D`](partition2D.md)
<!-- END GENERATED -->

Split a half-open interval into contiguous index ranges.

## Details

The returned pairs include the start and exclude the end. Earlier chunks take the extra elements when the interval length does not divide evenly. An empty interval produces one empty pair.

## Examples

### Basic Examples

```ts
partitionRange(1, 6, { targetChunkSize: 3, maxChunks: 2 }); // => [[1,4],[4,6]]
partitionRange(7, 7); // => [[7,7]]
```
