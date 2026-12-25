# bitNot_i32_array

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/bitwise.ts)

**Surfaces:** package root

**Usage**

```ts
bitNot_i32_array(a: Int32Array, result: Int32Array): void
```

**See Also:** [`bitAnd_i32_array`](bitAnd_i32_array.md) · [`bitOr_i32_array`](bitOr_i32_array.md) · [`bitXor_i32_array`](bitXor_i32_array.md) · [`leftShift_i32_array`](../d-l/leftShift_i32_array.md) · [`rightArithShift_i32_array`](../n-v/rightArithShift_i32_array.md) · [`rightLogShift_i32_array`](../n-v/rightLogShift_i32_array.md)
<!-- END GENERATED -->

Bitwise NOT of an `Int32Array` buffer, element-wise.

## Details

- `bitNot_i32_array(a, result)` stores the two's complement `~a[i]` for the shorter of the two buffers, so `~0` gives `-1` and `~-1` gives `0`.
- The kernel truncates to the shorter buffer, so a short `result` drops the tail without a trap.

## Examples

### Basic Examples

```ts
const r = new Int32Array(2);
bitNot_i32_array(new Int32Array([5, -1]), r);
Array.from(r); // => [-6, 0]
```

## See Also

[bitAnd_i32_array](bitAnd_i32_array.md), [bitOr_i32_array](bitOr_i32_array.md) and [bitXor_i32_array](bitXor_i32_array.md) are the binary forms.
