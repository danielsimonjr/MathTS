# powerSpectrum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/fft.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/fft.ts)

**Surfaces:** package root

**Usage**

```ts
powerSpectrum(data: Float64Array, n: i32, result: Float64Array): void
```

<!-- END GENERATED -->

Power spectrum of interleaved complex data.

## Details

- `powerSpectrum(data, n, result)` stores `re² + im²` of each interleaved pair `[re_k, im_k]` of the first `n` pairs in `result[k]`; `data` needs `2*n` slots and `result` needs `n`.
- The kernel is the output stage of the `fft`/`rfft` pair of the same file, and there is no power-of-two check here: the caller supplies `n`, and a too-short buffer traps with the bounds check.

## Examples

### Basic Examples

```ts
const r = new Float64Array(2);
powerSpectrum(complex_array_fill(2, 3, -4), 2, r);
Array.from(r); // => [25, 25]
```

## See Also

[fft](../../../functions/factories/d-h/fft.md) is the JS typed function of the same family, and [complex_array_abs_squared](../c-1/complex_array_abs_squared.md) computes the same squares element-wise.
