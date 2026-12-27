# chunkFloat64Array

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/strategies/chunk.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/strategies/chunk.ts)

**Surfaces:** package root

**Usage**

```ts
chunkFloat64Array(data: Float64Array, options?: ChunkOptions): ChunkResult<Float64Array>
```

**See Also:** [`calculateOptimalChunks`](calculateOptimalChunks.md) · [`chunkArray`](chunkArray.md) · [`mergeArrayChunks`](mergeArrayChunks.md) · [`mergeFloat64Chunks`](mergeFloat64Chunks.md) · [`partition2D`](partition2D.md) · [`partitionRange`](partitionRange.md)
<!-- END GENERATED -->

Split a floating-point array into views of the original buffer.

## Details

Writing to a view changes the input. Use `slice()` on a chunk when you need an independent copy.

## Examples

### Basic Examples

```ts
const data = Float64Array.of(1, 2, 3, 4);
const result = chunkFloat64Array(data, { targetChunkSize: 2, minChunkSize: 1, maxChunks: 2 });
result.numChunks; // => 2
result.chunks[1][0] = 9;
data[2]; // => 9
```

### Applications

Copy a chunk before changing it to preserve the original samples.

```ts
const data = Float64Array.of(1, 2, 3, 4);
const parts = chunkFloat64Array(data, { targetChunkSize: 2, minChunkSize: 1, maxChunks: 2 });
const local = parts.chunks[1].slice();
local[0] = 0;
data[2]; // => 3
```
