# legendre_p_ptr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/special-tails.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/special-tails.ts)

**Surfaces:** package root

**Usage**

```ts
legendre_p_ptr(order: f64, inPtr: usize, outPtr: usize, n: i32): void
```

**See Also:** [`chebyshev_t_ptr`](../b-g/chebyshev_t_ptr.md)
<!-- END GENERATED -->

Legendre polynomial over raw linear memory (pointer ABI).

## Details

- `legendre_p_ptr(order, inPtr, outPtr, n)` stores `legendreP(order, in[i])` in `out[i]`; the pointers are byte offsets into linear memory and the caller owns both buffers.
- `order` is a real value read by the scalar `legendreP` of the same file, so a fractional order stays valid.

## Examples

### Basic Examples

```ts
const inPtr = wasm.__pin(wasm.__new(16, 1));
const outPtr = wasm.__pin(wasm.__new(16, 1));
new Float64Array(wasm.memory.buffer, inPtr, 2).set([0, 1]);
legendre_p_ptr(2, inPtr, outPtr, 2);
Array.from(new Float64Array(wasm.memory.buffer, outPtr, 2)); // => [-0.5, 1]
wasm.__unpin(inPtr);
wasm.__unpin(outPtr);
```

## See Also

[legendre_fit_f64](legendre_fit_f64.md) fits the same basis over arrays, and [chebyshev_t_ptr](../b-g/chebyshev_t_ptr.md) is the sibling kernel.
