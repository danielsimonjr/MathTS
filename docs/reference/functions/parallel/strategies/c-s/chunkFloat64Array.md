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

Splits a `Float64Array` into chunk views of the original buffer.

## Details

- Split ranges are `subarray` views — no copy — so a chunk's `buffer` is the caller's buffer, and writes through a chunk mutate the input. A single planned chunk returns `data` itself.
- The result carries `chunks`, `chunkInfo` (one `{ startIndex, endIndex, length, chunkIndex }` per chunk), `totalElements` and `numChunks`. Empty input gives empty `chunks` and `numChunks` 0.
- The plan comes from [`calculateOptimalChunks`](calculateOptimalChunks.md): the default `minChunkSize` of 1 000 keeps every array below 2 000 elements whole unless `maxChunks` forces a split.
- In the unbalanced plan (`balanced: false`) each chunk holds at least `minChunkSize` elements instead of an even split, so the piece count can come out below the planned count.

## Examples

### Basic Examples

```ts
const cs = chunkFloat64Array(Float64Array.from([1, 2, 3, 4, 5]), { minChunkSize: 2, maxChunks: 3 });
cs.chunks.map((c) => Array.from(c)); // => [[1, 2, 3], [4, 5]]
cs.numChunks; // => 2
cs.chunkInfo[1].startIndex; // => 3
cs.chunks[0].byteLength; // => 24
```

`cs.chunks[0].byteLength` is 24 — the view wraps three doubles — while the shared `buffer` of the view is the five-element buffer of the input.

## See Also

[`mergeFloat64Chunks`](mergeFloat64Chunks.md) is the inverse, [`chunkArray`](chunkArray.md) chunks as copies instead of views, and [`chunkTyped`](../../workerpool/a-t/chunkTyped.md) slices buffers that a transfer needs.
