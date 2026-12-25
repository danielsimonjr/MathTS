# rightLogShift_i32_array

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/bitwise.ts)

**Surfaces:** package root

**Usage**

```ts
rightLogShift_i32_array(a: Int32Array, b: Int32Array, result: Int32Array): void
```

**See Also:** [`bitAnd_i32_array`](../b/bitAnd_i32_array.md) · [`bitNot_i32_array`](../b/bitNot_i32_array.md) · [`bitOr_i32_array`](../b/bitOr_i32_array.md) · [`bitXor_i32_array`](../b/bitXor_i32_array.md) · [`leftShift_i32_array`](../d-l/leftShift_i32_array.md) · [`rightArithShift_i32_array`](rightArithShift_i32_array.md)
<!-- END GENERATED -->

Logical right shift of two `Int32Array` buffers, element-wise.

## Details

- `rightLogShift_i32_array(a, b, result)` casts each value through `u32`, shifts with zero fill, and reinterprets the result as `i32`, so a high bit becomes negative above `2^31`.
- The kernel truncates to the shortest buffer, and the WebAssembly shift masks the count modulo 32.

## Examples

### Basic Examples

```ts
const r = new Int32Array(2);
rightLogShift_i32_array(new Int32Array([-8, 32]), new Int32Array([2, 33]), r);
Array.from(r); // => [1073741822, 16]
```

## See Also

[rightArithShift_i32_array](rightArithShift_i32_array.md) keeps the sign bit, and [leftShift_i32_array](../d-l/leftShift_i32_array.md) shifts the other way.
