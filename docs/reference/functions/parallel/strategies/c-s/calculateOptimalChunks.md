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

Chooses how many chunks a size splits into, from the chunking options alone.

## Details

- The count is the clamp `1 .. min(maxChunks, wanted, totalElements)`: `wanted` is `ceil(totalElements / targetChunkSize)` when a positive `targetChunkSize` is given, otherwise `floor(totalElements / minChunkSize)`. `totalElements === 0` gives 0.
- Defaults: `minChunkSize` 1 000, `maxChunks` the logical CPU count in Node or `navigator.hardwareConcurrency` in a browser (a host without a count reports 4), `targetChunkSize` 0, `balanced` true.
- Invalid options throw: a `minChunkSize` that is not finite and positive and a `targetChunkSize` below 0 throw `RangeError`; `maxChunks` must be an integer of at least 1.
- The count never exceeds `totalElements`, so the balanced plan that follows it leaves no chunk empty.

## Examples

### Basic Examples

```ts
calculateOptimalChunks(10500, { maxChunks: 12 }); // => 10
calculateOptimalChunks(10500, { maxChunks: 3 }); // => 3
calculateOptimalChunks(10500, { maxChunks: 12, targetChunkSize: 1000 }); // => 11
calculateOptimalChunks(0, { maxChunks: 12 }); // => 0
```

## See Also

[`chunkArray`](chunkArray.md) and [`chunkFloat64Array`](chunkFloat64Array.md) materialize the plan, and [`partitionRange`](partitionRange.md) maps it onto a `[start, end)` range.
