# erfi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/special.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/special.ts)

**Surfaces:** package root

**Usage**

```ts
erfi(x: f64): f64
```

<!-- END GENERATED -->

Imaginary error function of an `f64`.

## Details

- `erfi(x)` returns `erfi(x) = -i * erf(i*x)`, implemented as a real function that scales the power series or continued fraction of the source file for the two ranges.
- The kernel is odd: `erfi(-x) = -erfi(x)`, and `erfi(0)` gives `0`.
- The JS dispatch layer only calls this kernel inside its measured size band; the assembly form takes one value at a time.

## Examples

### Basic Examples

```ts
wasm.erfi(0.5); // => 0.6149520946965108
```

## See Also

[lgamma_f64](../../array-kernels/l-w/lgamma_f64.md) is the log-gamma of the same special-function family, and [atanh_f64](../a-2/atanh_f64.md) is a real-axis special value.
