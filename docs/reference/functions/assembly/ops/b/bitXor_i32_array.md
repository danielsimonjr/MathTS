# bitXor_i32_array

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/bitwise.ts)

**Surfaces:** package root

**Usage**

```ts
bitXor_i32_array(a: Int32Array, b: Int32Array, result: Int32Array): void
```

**See Also:** [`bitAnd_i32_array`](bitAnd_i32_array.md) · [`bitNot_i32_array`](bitNot_i32_array.md) · [`bitOr_i32_array`](bitOr_i32_array.md) · [`leftShift_i32_array`](../d-l/leftShift_i32_array.md) · [`rightArithShift_i32_array`](../n-v/rightArithShift_i32_array.md) · [`rightLogShift_i32_array`](../n-v/rightLogShift_i32_array.md)
<!-- END GENERATED -->

Bitwise XOR of two `Int32Array` buffers, element-wise.

## Details

- `bitXor_i32_array(a, b, result)` stores `a[i] ^ b[i]` for the shorter of the three buffers, so a short `result` drops the tail without a trap.
- The operation is the WebAssembly `i32.xor` instruction per element.

## Examples

### Basic Examples

```ts
const r = new Int32Array(2);
bitXor_i32_array(new Int32Array([5, 9]), new Int32Array([3, 5]), r);
Array.from(r); // => [6, 12]
```

## See Also

[bitAnd_i32_array](bitAnd_i32_array.md) and [bitOr_i32_array](bitOr_i32_array.md) are the other two binary ops, and [rightLogShift_i32_array](../n-v/rightLogShift_i32_array.md) shifts instead.
