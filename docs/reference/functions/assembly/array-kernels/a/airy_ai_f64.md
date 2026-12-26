# airy_ai_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/specfun/airy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/specfun/airy.ts)

**Surfaces:** package root

**Usage**

```ts
airy_ai_f64(xs: Float64Array): Float64Array
```

**See Also:** [`airy_bi_f64`](airy_bi_f64.md)
<!-- END GENERATED -->

Airy function of the first kind over an array.

## Details

- `airy_ai_f64(xs)` returns a fresh `Float64Array` with `Ai(x)` for every element: the convergent power series at small magnitude and the asymptotic expansion above the switch magnitude, stopping the asymptotic series near its smallest term.
- `Ai(0)` gives the constant `0.3550280538878172`, and large negative inputs keep the oscillatory form.

## Examples

### Basic Examples

```ts
Array.from(airy_ai_f64(new Float64Array([0, 1]))); // => [0.3550280538878172, 0.13529241631288141]
```

## See Also

[airy_bi_f64](airy_bi_f64.md) is the second solution, and [lgamma_f64](../l-w/lgamma_f64.md) is the sibling special function.
