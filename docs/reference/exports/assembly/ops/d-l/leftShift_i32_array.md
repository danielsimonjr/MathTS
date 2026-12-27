# leftShift_i32_array

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/bitwise.ts)

**Surfaces:** package root

**Usage**

```ts
leftShift_i32_array(a: Int32Array, b: Int32Array, result: Int32Array): void
```

**See Also:** [`bitAnd_i32_array`](../b/bitAnd_i32_array.md) · [`bitNot_i32_array`](../b/bitNot_i32_array.md) · [`bitOr_i32_array`](../b/bitOr_i32_array.md) · [`bitXor_i32_array`](../b/bitXor_i32_array.md) · [`rightArithShift_i32_array`](../n-v/rightArithShift_i32_array.md) · [`rightLogShift_i32_array`](../n-v/rightLogShift_i32_array.md)
<!-- END GENERATED -->

Left shift of two `Int32Array` buffers, element-wise.

## Details

- `leftShift_i32_array(a, b, result)` stores `a[i] << b[i]`; the WebAssembly shift masks the count modulo 32, which matches JavaScript on `Int32Array` members.
- A shift count of `33` behaves like `1`, and the result keeps the signed overflow of the shift.

## Examples

### Basic Examples

```ts
const r = new Int32Array(2);
leftShift_i32_array(new Int32Array([1, -1]), new Int32Array([4, 33]), r);
Array.from(r); // => [16, -2]
```

## See Also

[rightArithShift_i32_array](../n-v/rightArithShift_i32_array.md) keeps the sign bit, and [rightLogShift_i32_array](../n-v/rightLogShift_i32_array.md) fills from the left with zeros.
