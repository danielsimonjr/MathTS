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

Splits an array into chunk copies.

## Details

- Each chunk is a `slice` copy of its range of the input; mutating a chunk never touches the input. A single planned chunk returns `data` itself, not a copy.
- The plan runs with a minimum chunk size of 0 — not the `Float64` default of 1 000 — so a small array can still divide to `maxChunks` pieces.
- The result carries `chunks`, `chunkInfo`, `totalElements` and `numChunks`; empty input gives empty `chunks` and `numChunks` 0.
- Generic elements are preserved by the shallow copy: chunks of object or nested-array inputs are arrays of their members.

## Examples

### Basic Examples

```ts
chunkArray([1, 2, 3, 4, 5], { minChunkSize: 2, maxChunks: 3 }).chunks; // => [[1, 2, 3], [4, 5]]
chunkArray(['a', 'b', 'c'], { minChunkSize: 5 }).chunks; // => [['a', 'b', 'c']]
```

## See Also

[`mergeArrayChunks`](mergeArrayChunks.md) is the inverse, [`chunkFloat64Array`](chunkFloat64Array.md) chunks as views instead of copies, and [`partitionRange`](partitionRange.md) gives the ranges without the copies.
