# bitNot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/bitwise.ts)

**Surfaces:** package root

**Usage**

```ts
bitNot(a: Int32Array, options?: ChunkOptions): Int32Array
```

**See Also:** [`bitAnd`](bitAnd.md) · [`bitOr`](bitOr.md) · [`bitXor`](bitXor.md) · [`leftShift`](leftShift.md) · [`rightArithShift`](../r/rightArithShift.md) · [`rightLogShift`](../r/rightLogShift.md)
<!-- END GENERATED -->

Bitwise NOT of an `Int32Array`.

## Details

- `bitNot(a, options?)` returns a fresh `Int32Array` where element `i` is `~a[i]` — JavaScript 32-bit two's-complement bitwise NOT, so `~x === -(x + 1)`. The input does not change.
- The work runs in-process and chunked, exactly like [`bitAnd`](bitAnd.md); the chunking is an allocation pattern, not a worker dispatch — the worker kernel registry is keyed on `Float64Array` buffers.
- `options` is the `ChunkOptions` surface.

## Examples

### Basic Examples

```ts
Array.from(bitNot(Int32Array.from([1, -1]))); // => [-2, 0]
```

## See Also

[`bitAnd`](bitAnd.md), [`bitOr`](bitOr.md) and [`bitXor`](bitXor.md) are the sibling binary operations.
