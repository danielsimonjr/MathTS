# airy_bi_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/specfun/airy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/specfun/airy.ts)

**Surfaces:** package root

**Usage**

```ts
airy_bi_f64(xs: Float64Array): Float64Array
```

**See Also:** [`airy_ai_f64`](airy_ai_f64.md)
<!-- END GENERATED -->

Airy function of the second kind over an array.

## Details

- `airy_bi_f64(xs)` returns a fresh `Float64Array` with `Bi(x)` for every element: the convergent power series at small magnitude and the asymptotic expansion above the switch magnitude, stopping the asymptotic series near its smallest term.
- `Bi(0)` gives the constant `0.6149266274460007`, and large positive inputs grow like `exp(x^(3/2))`.

## Examples

### Basic Examples

```ts
Array.from(airy_bi_f64(new Float64Array([0, 1]))); // => [0.6149266274460007, 1.2074235949528713]
```

## See Also

[airy_ai_f64](airy_ai_f64.md) is the first solution, and [lgamma_f64](../l-w/lgamma_f64.md) is the sibling special function.
