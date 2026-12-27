# array_erfc_ptr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/elementwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/elementwise.ts)

**Surfaces:** package root

**Usage**

```ts
array_erfc_ptr(inPtr: usize, outPtr: usize, n: i32): void
```

**See Also:** [`array_abs_ptr`](array_abs_ptr.md) · [`array_atan_ptr`](array_atan_ptr.md) · [`array_atanh_ptr`](array_atanh_ptr.md) · [`array_cos_ptr`](array_cos_ptr.md) · [`array_cot_ptr`](array_cot_ptr.md) · [`array_csc_ptr`](array_csc_ptr.md) · [`array_exp_ptr`](array_exp_ptr.md) · [`array_expm1_ptr`](array_expm1_ptr.md)
<!-- END GENERATED -->

Complementary error function of `n` doubles over raw linear memory (pointer ABI).

## Details

- `array_erfc_ptr(inPtr, outPtr, n)` stores `erfc(in[i])` in `out[i]`; both pointers are byte offsets into linear memory and `n` is the element count.
- The scalar inside is the validated continued fraction: the `x < 1.5` side takes the Maclaurin series of `erf`, the upper range computes the small tail directly (modified Lentz), and no `1 - erf` cancellation happens.
- A negative input reflects through `erfc(-x) = 2 - erfc(x)`, and a `NaN` or infinite input propagates.

## Examples

### Basic Examples

```ts
const inPtr = wasm.__pin(wasm.__new(16, 1));
const outPtr = wasm.__pin(wasm.__new(16, 1));
new Float64Array(wasm.memory.buffer, inPtr, 2).set([0.5, 2]);
array_erfc_ptr(inPtr, outPtr, 2);
Array.from(new Float64Array(wasm.memory.buffer, outPtr, 2)); // => [0.4795001221869535, 0.004677734981047263]
wasm.__unpin(inPtr);
wasm.__unpin(outPtr);
```

## See Also

[lgamma_f64](../l-w/lgamma_f64.md) is the sibling special function, and [abs_f64](../../ops/a-1/abs_f64.md) is the simplest kernel of the same ABI.
