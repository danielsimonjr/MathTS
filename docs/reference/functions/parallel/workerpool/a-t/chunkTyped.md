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

Splits a typed array into `slice()` chunks that each own their buffer.

## Details

- Chunks are fresh copies, not views: a `subarray` shares the parent buffer, and a worker that reads `chunk.buffer` from index 0 would see the wrong region for every chunk after the first. `chunkTyped` slices so each chunk's buffer holds exactly its elements.
- The last chunk may be shorter than `chunkSize`; an empty input produces no chunks.
- `chunkSize` must be an integer of at least 1; anything else throws `RangeError('chunkSize')`.

## Examples

### Basic Examples

```ts
const cs = chunkTyped(Float64Array.from([1, 2, 3, 4, 5]), 2);
cs.map((c) => Array.from(c)); // => [[1, 2], [3, 4], [5]]
cs[0].buffer.byteLength; // => 16
```

`cs[0].buffer.byteLength` is 16 because each chunk carries its own buffer for two doubles.

## See Also

[`chunkPairTyped`](chunkPairTyped.md) aligns two operands, and [`chunkFloat64Array`](../../strategies/c-s/chunkFloat64Array.md) chunks as views when no transfer follows.
