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

Maps a chunk plan onto a contiguous index range.

## Details

- Returns `[start, end)` pairs. The chunk count comes from [`calculateOptimalChunks`](calculateOptimalChunks.md) on `end - start`; a count of at most 1 gives the single pair `[start, end)`, so an empty range returns one pair of length 0.
- The even plan gives the first `totalElements % numChunks` chunks one extra element, so every element of the range is covered exactly once.
- The unbalanced plan (`balanced: false`) starts a new chunk whenever the current one reaches the fixed size — the piece count can come out below the planned count.

## Examples

### Basic Examples

```ts
partitionRange(0, 5, { minChunkSize: 2, maxChunks: 3 }); // => [[0, 3], [3, 5]]
partitionRange(10, 10); // => [[10, 10]]
```

## See Also

[`partition2D`](partition2D.md) bands a matrix by rows with the same options, and [`calculateOptimalChunks`](calculateOptimalChunks.md) names the count.
