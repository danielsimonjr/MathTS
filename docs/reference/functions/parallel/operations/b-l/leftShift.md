# leftShift

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/bitwise.ts)

**Surfaces:** package root

**Usage**

```ts
leftShift(a: Int32Array, b: Int32Array | number, options?: ChunkOptions): Int32Array
```

**See Also:** [`bitAnd`](bitAnd.md) · [`bitNot`](bitNot.md) · [`bitOr`](bitOr.md) · [`bitXor`](bitXor.md) · [`rightArithShift`](../r/rightArithShift.md) · [`rightLogShift`](../r/rightLogShift.md)
<!-- END GENERATED -->

Element-wise left shift of an `Int32Array`.

## Details

- `leftShift(a, b, options?)` returns a fresh `Int32Array` where element `i` is `a[i] << b[i]`. `b` is either an `Int32Array` of per-element counts or a single `number` applied to every element; the inputs do not change.
- Shift counts follow JavaScript's own rule: the count masks to its low 5 bits, so values of 32 or more fold back into `[0, 31]` and negative counts shift in the opposite direction's place.
- The work runs in-process and chunked, exactly like [`bitAnd`](bitAnd.md); the chunking is an allocation pattern, not a worker dispatch — the worker kernel registry is keyed on `Float64Array` buffers.
- `options` is the `ChunkOptions` surface.

## Examples

### Basic Examples

```ts
Array.from(leftShift(Int32Array.from([1, 2]), Int32Array.from([3, 3]))); // => [8, 16]
Array.from(leftShift(Int32Array.from([1, 2]), Int32Array.from([1, 3]))); // => [2, 16]
```

## See Also

[`rightArithShift`](../r/rightArithShift.md) and [`rightLogShift`](../r/rightLogShift.md) are the two right shifts, and [`bitNot`](bitNot.md) the unary bitwise form.
