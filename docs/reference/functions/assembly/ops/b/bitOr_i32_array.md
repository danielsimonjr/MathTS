# bitOr_i32_array

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/bitwise.ts)

**Surfaces:** package root

**Usage**

```ts
bitOr_i32_array(a: Int32Array, b: Int32Array, result: Int32Array): void
```

**See Also:** [`bitAnd_i32_array`](bitAnd_i32_array.md) · [`bitNot_i32_array`](bitNot_i32_array.md) · [`bitXor_i32_array`](bitXor_i32_array.md) · [`leftShift_i32_array`](../d-l/leftShift_i32_array.md) · [`rightArithShift_i32_array`](../n-v/rightArithShift_i32_array.md) · [`rightLogShift_i32_array`](../n-v/rightLogShift_i32_array.md)
<!-- END GENERATED -->

Bitwise OR of two `Int32Array` buffers, element-wise.

## Details

- `bitOr_i32_array(a, b, result)` stores `a[i] | b[i]` for the shorter of the three buffers, so a short `result` drops the tail without a trap.
- The operation is the WebAssembly `i32.or` instruction per element.

## Examples

### Basic Examples

```ts
const r = new Int32Array(2);
bitOr_i32_array(new Int32Array([6, 12]), new Int32Array([3, 10]), r);
Array.from(r); // => [7, 14]
```

## See Also

[bitAnd_i32_array](bitAnd_i32_array.md) and [bitXor_i32_array](bitXor_i32_array.md) are the other two binary ops.
