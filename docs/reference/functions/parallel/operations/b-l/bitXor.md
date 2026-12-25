# bitXor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/bitwise.ts)

**Surfaces:** package root

**Usage**

```ts
bitXor(a: Int32Array, b: Int32Array, options?: ChunkOptions): Int32Array
```

**See Also:** [`bitAnd`](bitAnd.md) · [`bitNot`](bitNot.md) · [`bitOr`](bitOr.md) · [`leftShift`](leftShift.md) · [`rightArithShift`](../r/rightArithShift.md) · [`rightLogShift`](../r/rightLogShift.md)
<!-- END GENERATED -->

Bitwise XOR of two equal-length `Int32Array`s.

## Details

- `bitXor(a, b, options?)` returns a fresh `Int32Array` where element `i` is `a[i] ^ b[i]` — JavaScript 32-bit two's-complement bitwise XOR. The inputs do not change.
- The work runs in-process and chunked, exactly like [`bitAnd`](bitAnd.md); the chunking is an allocation pattern, not a worker dispatch — the worker kernel registry is keyed on `Float64Array` buffers.
- `options` is the `ChunkOptions` surface.

## Examples

### Basic Examples

```ts
Array.from(bitXor(Int32Array.from([1, 3]), Int32Array.from([3, 1]))); // => [2, 2]
```

## See Also

[`bitAnd`](bitAnd.md) and [`bitOr`](bitOr.md) are the sibling binary operations, and [`bitNot`](bitNot.md) the unary form.
