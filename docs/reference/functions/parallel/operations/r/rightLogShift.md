# rightLogShift

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/bitwise.ts)

**Surfaces:** package root

**Usage**

```ts
rightLogShift(a: Int32Array, b: Int32Array | number, options?: ChunkOptions): Int32Array
```

**See Also:** [`bitAnd`](../b-l/bitAnd.md) · [`bitNot`](../b-l/bitNot.md) · [`bitOr`](../b-l/bitOr.md) · [`bitXor`](../b-l/bitXor.md) · [`leftShift`](../b-l/leftShift.md) · [`rightArithShift`](rightArithShift.md)
<!-- END GENERATED -->

Element-wise logical right shift of an `Int32Array`.

## Details

- `rightLogShift(a, b, options?)` returns a fresh `Int32Array` where element `i` is `a[i] >>> b[i]`. The `>>>` operator produces an unsigned 32-bit value, and the `Int32Array` store wraps it back into the signed range — the `(x >>> n) | 0` idiom — so results of 2³¹ or above carry a negative sign bit. `b` is either an `Int32Array` of per-element counts or a single `number`.
- Shift counts follow JavaScript's 5-bit masking rule, as in [`leftShift`](../b-l/leftShift.md).
- The work runs in-process and chunked, exactly like [`bitAnd`](../b-l/bitAnd.md); the chunking is an allocation pattern, not a worker dispatch.
- `options` is the `ChunkOptions` surface.

## Examples

### Basic Examples

```ts
Array.from(rightLogShift(Int32Array.from([-8, 1]), Int32Array.from([1, 1]))); // => [2147483644, 0]
```

`−8` as an unsigned 32-bit pattern is `2³² − 8`; one shift right by 1 gives `2³¹ − 4`, which the `Int32Array` store reads as a positive value.

## See Also

[`rightArithShift`](rightArithShift.md) sign-extends instead, and [`leftShift`](../b-l/leftShift.md) shifts the other way.
