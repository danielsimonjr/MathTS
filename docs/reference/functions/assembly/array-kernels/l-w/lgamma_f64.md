# lgamma_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/specfun/lgamma.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/specfun/lgamma.ts)

**Surfaces:** package root

**Usage**

```ts
lgamma_f64(xs: Float64Array): Float64Array
```

<!-- END GENERATED -->

Log-gamma over an array.

## Details

- `lgamma_f64(xs)` returns a fresh `Float64Array` with `log(Γ(x))` for every element, over the extended-double-precision helper the file header documents.
- A positive half-integer or integer argument takes the exact value: `lgamma(0.5)` gives `0.5723649429247001` (the log of `√π`), and `lgamma(1)` gives `0`.
- The kernel never traps; pole values carry the arithmetic result of the helpers.

## Examples

### Basic Examples

```ts
Array.from(lgamma_f64(new Float64Array([0.5, 5]))); // => [0.5723649429247001, 3.1780538303479458]
```

## See Also

[airy_ai_f64](../a/airy_ai_f64.md) and [airy_bi_f64](../a/airy_bi_f64.md) share the double-double helpers, and [array_erfc_ptr](../a/array_erfc_ptr.md) is the error-function kernel.
