# bitAnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/bitwise.ts)

**Surfaces:** package root

**Usage**

```ts
bitAnd(a: Int32Array, b: Int32Array, options?: ChunkOptions): Int32Array
```

**See Also:** [`bitNot`](bitNot.md) · [`bitOr`](bitOr.md) · [`bitXor`](bitXor.md) · [`leftShift`](leftShift.md) · [`rightArithShift`](../r/rightArithShift.md) · [`rightLogShift`](../r/rightLogShift.md)
<!-- END GENERATED -->

Bitwise AND of two equal-length `Int32Array`s.

## Details

- `bitAnd(a, b, options?)` returns a fresh `Int32Array` where element `i` is `a[i] & b[i]` — JavaScript 32-bit two's-complement bitwise AND. The inputs do not change.
- The work runs in-process, chunked for parity with the Float64 operations: the chunking bounds peak allocation for very large arrays and keeps the call shape uniform with the rest of the parallel API. The chunking does not dispatch to workers — the worker kernel registry is keyed on `Float64Array` buffers, so cross-thread bitwise dispatch is out of scope.
- `options` is the `ChunkOptions` surface (`minChunkSize`, `maxChunks`, `targetChunkSize`, `balanced`); its effect is allocation pattern, not execution mode.

## Examples

### Basic Examples

```ts
Array.from(bitAnd(Int32Array.from([1, 2, 3]), Int32Array.from([3, 2, 1]))); // => [1, 2, 1]
```

## See Also

[`bitNot`](bitNot.md) is the unary form, and [`leftShift`](leftShift.md) the first of the three shift operations.
