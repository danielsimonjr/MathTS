# mergeArrayChunks

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/strategies/chunk.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/strategies/chunk.ts)

**Surfaces:** package root

**Usage**

```ts
mergeArrayChunks<T>(chunks: T[][]): T[]
```

**See Also:** [`calculateOptimalChunks`](calculateOptimalChunks.md) · [`chunkArray`](chunkArray.md) · [`chunkFloat64Array`](chunkFloat64Array.md) · [`mergeFloat64Chunks`](mergeFloat64Chunks.md) · [`partition2D`](partition2D.md) · [`partitionRange`](partitionRange.md)
<!-- END GENERATED -->

Concatenate array chunks in their supplied order.

## Details

The function flattens one level. Restore the original chunk order first when workers finish out of order.

## Examples

### Basic Examples

```ts
mergeArrayChunks([[1], [], [2, 3]]); // => [1,2,3]
mergeArrayChunks([]); // => []
```

### Possible Issues

Merging a single chunk returns that same object. Call `slice()` on the result to get an independent copy.

```ts
const part = [3, 4];
const merged = mergeArrayChunks([part]);
merged === part; // => true
merged.slice() === part; // => false
```
