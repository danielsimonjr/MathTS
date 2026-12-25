# bitAnd_i32_array

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/bitwise.ts)

**Surfaces:** package root

**Usage**

```ts
bitAnd_i32_array(a: Int32Array, b: Int32Array, result: Int32Array): void
```

**See Also:** [`bitNot_i32_array`](bitNot_i32_array.md) · [`bitOr_i32_array`](bitOr_i32_array.md) · [`bitXor_i32_array`](bitXor_i32_array.md) · [`leftShift_i32_array`](../d-l/leftShift_i32_array.md) · [`rightArithShift_i32_array`](../n-v/rightArithShift_i32_array.md) · [`rightLogShift_i32_array`](../n-v/rightLogShift_i32_array.md)
<!-- END GENERATED -->

Bitwise AND of two `Int32Array` buffers, element-wise.

## Details

- `bitAnd_i32_array(a, b, result)` stores `a[i] & b[i]` for the shorter of the three buffers, so a short `result` drops the tail without a trap.
- The operation is the WebAssembly `i32.and` instruction per element, and the sign bit takes part like any other bit.

## Examples

### Basic Examples

```ts
const r = new Int32Array(2);
bitAnd_i32_array(new Int32Array([6, 12]), new Int32Array([3, 10]), r);
Array.from(r); // => [2, 8]
```

## See Also

[bitOr_i32_array](bitOr_i32_array.md) and [bitXor_i32_array](bitXor_i32_array.md) are the other two binary ops, and [bitNot_i32_array](bitNot_i32_array.md) inverts one buffer.
