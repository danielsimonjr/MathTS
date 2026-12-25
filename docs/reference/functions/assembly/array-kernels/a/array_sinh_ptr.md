# array_sinh_ptr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/elementwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/elementwise.ts)

**Surfaces:** package root

**Usage**

```ts
array_sinh_ptr(inPtr: usize, outPtr: usize, n: i32): void
```

**See Also:** [`array_abs_ptr`](array_abs_ptr.md) · [`array_atan_ptr`](array_atan_ptr.md) · [`array_atanh_ptr`](array_atanh_ptr.md) · [`array_cos_ptr`](array_cos_ptr.md) · [`array_cot_ptr`](array_cot_ptr.md) · [`array_csc_ptr`](array_csc_ptr.md) · [`array_erfc_ptr`](array_erfc_ptr.md) · [`array_exp_ptr`](array_exp_ptr.md)
<!-- END GENERATED -->

Hyperbolic sine of `n` doubles over raw linear memory (pointer ABI).

## Details

- `array_sinh_ptr(inPtr, outPtr, n)` stores `Math.sinh(in[i])` in `out[i]`; both pointers are byte offsets into linear memory and `n` is the element count.
- A large element overflows to `Infinity` in its slot, and the caller owns both buffers.

## Examples

### Basic Examples

```ts
const inPtr = wasm.__pin(wasm.__new(16, 1));
const outPtr = wasm.__pin(wasm.__new(16, 1));
new Float64Array(wasm.memory.buffer, inPtr, 2).set([0.5, 2]);
array_sinh_ptr(inPtr, outPtr, 2);
Array.from(new Float64Array(wasm.memory.buffer, outPtr, 2)); // => [0.5210953054937474, 3.6268604078470186]
wasm.__unpin(inPtr);
wasm.__unpin(outPtr);
```

## See Also

[array_tanh_ptr](array_tanh_ptr.md) is the bounded form, and [sinh_f64](../../ops/n-v/sinh_f64.md) is the scalar kernel.
