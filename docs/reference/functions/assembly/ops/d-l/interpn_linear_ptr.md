# interpn_linear_ptr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/interpn.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/interpn.ts)

**Surfaces:** package root

**Usage**

```ts
interpn_linear_ptr(gridsPtr: usize, gridOffsetsPtr: usize, gridLensPtr: usize, stridesPtr: usize, valsPtr: usize, queryPtr: usize, outPtr: usize, dims: i32, nQueries: i32, locIdxPtr: usize, locFracPtr: usize): i32
```

<!-- END GENERATED -->

N-D multilinear interpolation on a regular grid (pointer ABI).

## Details

- `interpn_linear_ptr(gridsPtr, gridOffsetsPtr, gridLensPtr, stridesPtr, valsPtr, queryPtr, outPtr, dims, nQueries, locIdxPtr, locFracPtr)` evaluates up to 20 dimensions: `gridsPtr` holds the concatenated strictly-increasing grid coordinates of every axis, `gridOffsetsPtr`/`gridLensPtr` the `i32` offsets and lengths per axis, `stridesPtr` the row-major `i32` strides into the C-order values at `valsPtr`, and `queryPtr` the `nQueries × dims` coordinates.
- The per-axis cell indexes and fractional offsets land in the two scratch buffers `locIdxPtr` (`i32`) and `locFracPtr` (`f64`), and the kernel allocates nothing.
- The call returns `0` on success, or the 0-based failing query index plus `1` when any coordinate is out of bounds or `NaN`; the result of each query lands in `outPtr`.

## Examples

### Basic Examples

```ts
const g = wasm.__pin(wasm.__new(24, 1));
const go = wasm.__pin(wasm.__new(4, 1));
const gl = wasm.__pin(wasm.__new(4, 1));
const st = wasm.__pin(wasm.__new(4, 1));
const vv = wasm.__pin(wasm.__new(24, 1));
const qq = wasm.__pin(wasm.__new(8, 1));
const oo = wasm.__pin(wasm.__new(8, 1));
const li = wasm.__pin(wasm.__new(4, 1));
const lf = wasm.__pin(wasm.__new(8, 1));
new Float64Array(wasm.memory.buffer, g, 3).set([0, 1, 2]);
new Int32Array(wasm.memory.buffer, go, 1).set([0]);
new Int32Array(wasm.memory.buffer, gl, 1).set([3]);
new Int32Array(wasm.memory.buffer, st, 1).set([1]);
new Float64Array(wasm.memory.buffer, vv, 3).set([10, 20, 30]);
new Float64Array(wasm.memory.buffer, qq, 1).set([0.5]);
interpn_linear_ptr(g, go, gl, st, vv, qq, oo, 1, 1, li, lf); // => 0
Array.from(new Float64Array(wasm.memory.buffer, oo, 1)); // => [15]
wasm.__unpin(g);
wasm.__unpin(go);
wasm.__unpin(gl);
wasm.__unpin(st);
wasm.__unpin(vv);
wasm.__unpin(qq);
wasm.__unpin(oo);
wasm.__unpin(li);
wasm.__unpin(lf);
```

## See Also

[csr_matvec_ptr](../c-4/csr_matvec_ptr.md) shares the pointer-ABI layout rule, and [pairwise_sq_dist_ptr](../n-v/pairwise_sq_dist_ptr.md) is the SIMD distance kernel.
