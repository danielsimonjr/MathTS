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

- `lgamma_f64(xs)` returns a fresh `Float64Array` of `log(|Γ(x)|)` values. The absolute value keeps the result real even where gamma is negative.
- The result is zero at `1` and `2`, and positive infinity at zero and at every negative integer.

## Examples

### Basic Examples

```ts
Array.from(lgamma_f64(new Float64Array([0.5, 5]))); // => [0.5723649429247001, 3.1780538303479458]
```

### Possible Issues

A pole affects only the corresponding entry of the result.

```ts
Array.from(lgamma_f64(Float64Array.of(-0.5, 0, 1))); // => [1.2655121234846454, Infinity, 0]
```

## See Also

[airy_ai_f64](../a/airy_ai_f64.md) and [airy_bi_f64](../a/airy_bi_f64.md) share the double-double helpers, and [array_erfc_ptr](../a/array_erfc_ptr.md) is the error-function kernel.
