# array_abs_ptr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/elementwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/elementwise.ts)

**Surfaces:** package root

**Usage**

```ts
array_abs_ptr(inPtr: usize, outPtr: usize, n: i32): void
```

**See Also:** [`array_atan_ptr`](array_atan_ptr.md) · [`array_atanh_ptr`](array_atanh_ptr.md) · [`array_cos_ptr`](array_cos_ptr.md) · [`array_cot_ptr`](array_cot_ptr.md) · [`array_csc_ptr`](array_csc_ptr.md) · [`array_erfc_ptr`](array_erfc_ptr.md) · [`array_exp_ptr`](array_exp_ptr.md) · [`array_expm1_ptr`](array_expm1_ptr.md)
<!-- END GENERATED -->

Absolute value of `n` doubles over raw linear memory (pointer ABI).

## Details

- `array_abs_ptr(inPtr, outPtr, n)` stores `abs(in[i])` in `out[i]` for `i` in `0 … n-1`; both pointers are byte offsets into linear memory and `n` is the element count.
- The kernel is the out-of-place loop of the hot elementwise path: no managed-array copy per call, and the caller owns both buffers.
- A pointer pair with too little room traps through the shared `checkPairPtr` range check.

## Examples

### Basic Examples

```ts
const inPtr = wasm.__pin(wasm.__new(16, 1));
const outPtr = wasm.__pin(wasm.__new(16, 1));
new Float64Array(wasm.memory.buffer, inPtr, 2).set([0.5, -2]);
array_abs_ptr(inPtr, outPtr, 2);
Array.from(new Float64Array(wasm.memory.buffer, outPtr, 2)); // => [0.5, 2]
wasm.__unpin(inPtr);
wasm.__unpin(outPtr);
```

## See Also

[array_abs](../../ops/a-1/array_abs.md) is the managed-array form, and [array_exp_ptr](array_exp_ptr.md) applies a function instead.
