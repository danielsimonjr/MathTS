# bitOr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/bitwise.ts)

**Surfaces:** package root

**Usage**

```ts
bitOr(a: Int32Array, b: Int32Array, options?: ChunkOptions): Int32Array
```

**See Also:** [`bitAnd`](bitAnd.md) · [`bitNot`](bitNot.md) · [`bitXor`](bitXor.md) · [`leftShift`](leftShift.md) · [`rightArithShift`](../r/rightArithShift.md) · [`rightLogShift`](../r/rightLogShift.md)
<!-- END GENERATED -->

Bitwise OR of two equal-length `Int32Array`s.

## Details

- `bitOr(a, b, options?)` returns a fresh `Int32Array` where element `i` is `a[i] | b[i]` — JavaScript 32-bit two's-complement bitwise OR. The inputs do not change.
- The work runs in-process and chunked, exactly like [`bitAnd`](bitAnd.md); the chunking is an allocation pattern, not a worker dispatch — the worker kernel registry is keyed on `Float64Array` buffers.
- `options` is the `ChunkOptions` surface.

## Examples

### Basic Examples

```ts
Array.from(bitOr(Int32Array.from([1, 2]), Int32Array.from([4, 4]))); // => [5, 6]
```

## See Also

[`bitAnd`](bitAnd.md) and [`bitXor`](bitXor.md) are the sibling binary operations, and [`bitNot`](bitNot.md) the unary form.
