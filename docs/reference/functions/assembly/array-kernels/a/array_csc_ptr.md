# array_csc_ptr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/elementwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/elementwise.ts)

**Surfaces:** package root

**Usage**

```ts
array_csc_ptr(inPtr: usize, outPtr: usize, n: i32): void
```

**See Also:** [`array_abs_ptr`](array_abs_ptr.md) · [`array_atan_ptr`](array_atan_ptr.md) · [`array_atanh_ptr`](array_atanh_ptr.md) · [`array_cos_ptr`](array_cos_ptr.md) · [`array_cot_ptr`](array_cot_ptr.md) · [`array_erfc_ptr`](array_erfc_ptr.md) · [`array_exp_ptr`](array_exp_ptr.md) · [`array_expm1_ptr`](array_expm1_ptr.md)
<!-- END GENERATED -->

Cosecant of `n` doubles over raw linear memory (pointer ABI).

## Details

- `array_csc_ptr(inPtr, outPtr, n)` stores `1 / Math.sin(in[i])` in `out[i]`; both pointers are byte offsets into linear memory and `n` is the element count.
- The multiples of `π` give `Infinity` or `NaN` in the slot per the IEEE rules, and the loop continues.

## Examples

### Basic Examples

```ts
const inPtr = wasm.__pin(wasm.__new(16, 1));
const outPtr = wasm.__pin(wasm.__new(16, 1));
new Float64Array(wasm.memory.buffer, inPtr, 2).set([0.5, 2]);
array_csc_ptr(inPtr, outPtr, 2);
Array.from(new Float64Array(wasm.memory.buffer, outPtr, 2)); // => [2.085829642933488, 1.0997501702946164]
wasm.__unpin(inPtr);
wasm.__unpin(outPtr);
```

## See Also

[array_sin_ptr](array_sin_ptr.md) is the reciprocal form, and [array_sec_ptr](array_sec_ptr.md) is the cosine reciprocal.
