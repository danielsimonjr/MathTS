# rightArithShift_i32_array

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/bitwise.ts)

**Surfaces:** package root

**Usage**

```ts
rightArithShift_i32_array(a: Int32Array, b: Int32Array, result: Int32Array): void
```

**See Also:** [`bitAnd_i32_array`](../b/bitAnd_i32_array.md) · [`bitNot_i32_array`](../b/bitNot_i32_array.md) · [`bitOr_i32_array`](../b/bitOr_i32_array.md) · [`bitXor_i32_array`](../b/bitXor_i32_array.md) · [`leftShift_i32_array`](../d-l/leftShift_i32_array.md) · [`rightLogShift_i32_array`](rightLogShift_i32_array.md)
<!-- END GENERATED -->

Arithmetic right shift of two `Int32Array` buffers, element-wise.

## Details

- `rightArithShift_i32_array(a, b, result)` stores the sign-preserving `a[i] >> b[i]`, so a negative value stays negative.
- The WebAssembly shift masks the count modulo 32, which matches JavaScript on `Int32Array` members, and the kernel truncates to the shortest buffer.

## Examples

### Basic Examples

```ts
const r = new Int32Array(2);
rightArithShift_i32_array(new Int32Array([-8, 32]), new Int32Array([2, 33]), r);
Array.from(r); // => [-2, 16]
```

## See Also

[rightLogShift_i32_array](rightLogShift_i32_array.md) fills from the left with zeros, and [leftShift_i32_array](../d-l/leftShift_i32_array.md) shifts the other way.
