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

Join floating-point chunks in their supplied order.

## Details

The result stores the values contiguously. Chunks can have different lengths, including zero.

## Examples

### Basic Examples

```ts
const parts = [Float64Array.of(1, 2), Float64Array.of(3)];
Array.from(mergeFloat64Chunks(parts)); // => [1,2,3]
mergeFloat64Chunks([]).length; // => 0
```

### Possible Issues

Merging a single chunk returns that same object. Call `slice()` on the result to get an independent copy.

```ts
const part = Float64Array.of(3, 4);
const merged = mergeFloat64Chunks([part]);
merged === part; // => true
merged.slice() === part; // => false
```
