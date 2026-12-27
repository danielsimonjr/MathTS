# chunkTyped

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/numeric-kernels/chunk-typed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/numeric-kernels/chunk-typed.ts)

**Surfaces:** package root

**Usage**

```ts
chunkTyped<T extends Float64Array | Int32Array>(data: T, chunkSize: number): T[]
```

**See Also:** [`chunkPairTyped`](chunkPairTyped.md)
<!-- END GENERATED -->

Splits a typed array into chunks of at most `chunkSize` elements.

## Details

- `chunkTyped(data, chunkSize)` returns the chunks in source order, and the last chunk may be shorter.
- Every chunk is a `slice()` copy that owns its buffer, because a worker kernel reads a chunk buffer from index `0`; a `subarray` view would point every chunk after the first into the wrong region.
- A `chunkSize` that is not an integer, or is below `1`, throws `RangeError: chunkSize`.

## Examples

### Basic Examples

```ts
const chunks = chunkTyped(Float64Array.from([1, 2, 3, 4, 5]), 2);
chunks.map((c) => c.length); // => [2, 2, 1]
chunks[1].byteLength; // => 16
```

## See Also

[`chunkPairTyped`](chunkPairTyped.md) splits two operands into aligned pairs.
