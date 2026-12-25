# chunkPairTyped

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/numeric-kernels/chunk-typed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/numeric-kernels/chunk-typed.ts)

**Surfaces:** package root

**Usage**

```ts
chunkPairTyped<T extends Float64Array | Int32Array>(a: T, b: T, chunkSize: number): [T, T][]
```

**See Also:** [`chunkTyped`](chunkTyped.md)
<!-- END GENERATED -->

Splits two same-kind typed arrays into aligned chunks.

## Details

- `chunkPairTyped(a, b, chunkSize)` walks the index range of `a` and slices the same `[i, end)` window from both operands, so every pair holds two equal-length chunks of the same kind (`Float64Array` or `Int32Array`).
- Each chunk is a `slice()` copy that owns its buffer. A `subarray` shares the parent buffer, and a worker kernel that reads a chunk buffer from index `0` would read the wrong region for every chunk after the first.
- The pairs stay in source order, and the last pair may be short.
- A `chunkSize` that is not an integer, or is below `1`, throws `RangeError`.

## Examples

### Basic Examples

```ts
const pairs = chunkPairTyped(
  Float64Array.from([1, 2, 3, 4, 5]),
  Float64Array.from([10, 20, 30, 40, 50]),
  2
);
pairs.length; // => 3
pairs[2][0].length; // => 1
pairs[2][1][0]; // => 50
```

## See Also

[`chunkTyped`](chunkTyped.md) splits one operand.
