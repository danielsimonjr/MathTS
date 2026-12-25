# chebyshev_t_ptr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/special-tails.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/special-tails.ts)

**Surfaces:** package root

**Usage**

```ts
chebyshev_t_ptr(order: f64, inPtr: usize, outPtr: usize, n: i32): void
```

**See Also:** [`legendre_p_ptr`](../l-w/legendre_p_ptr.md)
<!-- END GENERATED -->

Chebyshev polynomial of the first kind over raw linear memory (pointer ABI).

## Details

- `chebyshev_t_ptr(order, inPtr, outPtr, n)` stores `chebyshevT(order, in[i])` in `out[i]`; the pointers are byte offsets into linear memory and the caller owns both buffers.
- `order` is a real value read by the scalar `chebyshevT` of the same file, so a fractional order stays valid.

## Examples

### Basic Examples

```ts
const inPtr = wasm.__pin(wasm.__new(16, 1));
const outPtr = wasm.__pin(wasm.__new(16, 1));
new Float64Array(wasm.memory.buffer, inPtr, 2).set([0, 1]);
chebyshev_t_ptr(2, inPtr, outPtr, 2);
Array.from(new Float64Array(wasm.memory.buffer, outPtr, 2)); // => [-1, 1]
wasm.__unpin(inPtr);
wasm.__unpin(outPtr);
```

## See Also

[cheb_fit_f64](cheb_fit_f64.md) fits the same basis over arrays, and [legendre_p_ptr](../l-w/legendre_p_ptr.md) is the sibling kernel.
