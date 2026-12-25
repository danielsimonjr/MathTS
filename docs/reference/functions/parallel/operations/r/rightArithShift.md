# rightArithShift

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/bitwise.ts)

**Surfaces:** package root

**Usage**

```ts
rightArithShift(a: Int32Array, b: Int32Array | number, options?: ChunkOptions): Int32Array
```

**See Also:** [`bitAnd`](../b-l/bitAnd.md) · [`bitNot`](../b-l/bitNot.md) · [`bitOr`](../b-l/bitOr.md) · [`bitXor`](../b-l/bitXor.md) · [`leftShift`](../b-l/leftShift.md) · [`rightLogShift`](rightLogShift.md)
<!-- END GENERATED -->

Element-wise arithmetic right shift of an `Int32Array`.

## Details

- `rightArithShift(a, b, options?)` returns a fresh `Int32Array` where element `i` is `a[i] >> b[i]` — the sign-preserving right shift. `b` is either an `Int32Array` of per-element counts or a single `number`.
- Shift counts follow JavaScript's 5-bit masking rule, as in [`leftShift`](../b-l/leftShift.md).
- The work runs in-process and chunked, exactly like [`bitAnd`](../b-l/bitAnd.md); the chunking is an allocation pattern, not a worker dispatch.
- `options` is the `ChunkOptions` surface.

## Examples

### Basic Examples

```ts
Array.from(rightArithShift(Int32Array.from([-8, 4]), Int32Array.from([1, 1]))); // => [-4, 2]
```

## See Also

[`rightLogShift`](rightLogShift.md) zero-fills instead of sign-extending, and [`leftShift`](../b-l/leftShift.md) shifts the other way.
