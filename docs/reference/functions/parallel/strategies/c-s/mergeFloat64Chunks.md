# mergeFloat64Chunks

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/strategies/chunk.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/strategies/chunk.ts)

**Surfaces:** package root

**Usage**

```ts
mergeFloat64Chunks(chunks: Float64Array[]): Float64Array
```

**See Also:** [`calculateOptimalChunks`](calculateOptimalChunks.md) · [`chunkArray`](chunkArray.md) · [`chunkFloat64Array`](chunkFloat64Array.md) · [`mergeArrayChunks`](mergeArrayChunks.md) · [`partition2D`](partition2D.md) · [`partitionRange`](partitionRange.md)
<!-- END GENERATED -->

Concatenates chunk arrays back into one `Float64Array`.

## Details

- The result is a new buffer: every chunk is set into it in order. Zero chunks give an empty array, and one chunk returns that chunk unchanged (same reference).
- Round-trips [`chunkFloat64Array`](chunkFloat64Array.md): merging the chunk views restores the original order and length.

## Examples

### Basic Examples

```ts
Array.from(mergeFloat64Chunks([Float64Array.from([1, 2]), Float64Array.from([3])])); // => [1, 2, 3]
mergeFloat64Chunks([]).length; // => 0
```

## See Also

[`chunkFloat64Array`](chunkFloat64Array.md) is the inverse, and [`mergeArrayChunks`](mergeArrayChunks.md) is the generic-array form.
