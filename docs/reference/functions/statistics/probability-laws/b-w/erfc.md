# erfc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/error-beta-gamma.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/error-beta-gamma.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
erfc(args_0: BigNumber): number
erfc(args_0: Complex): Complex
erfc(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
erfc(args_0: Fraction): number
erfc(args_0: bigint): number
erfc(args_0: number): number
erfc(...args: unknown[]): number | Complex | Float64Array<ArrayBufferLike>
```

**See Also:** [`beta`](beta.md) · [`betainc`](betainc.md) · [`betaincc`](betaincc.md) · [`digamma`](digamma.md) · [`erfi`](erfi.md) · [`gammaUpper`](gammaUpper.md) · [`gammainc`](gammainc.md) · [`gammaincc`](gammaincc.md)
<!-- END GENERATED -->

Complementary error function `erfc(x) = 1 - erf(x)` = `(2/sqrt(pi)) * Integral_x^inf exp(-t^2)/dt`.

## Details

- A `number`, `bigint`, `Fraction` or `BigNumber` input returns a `number`.
- A `Complex` input evaluates `erfc` on the complex plane through the Faddeeva function and returns an `erfc`-consistent `Complex`.
- A `Float64Array` input returns an element-wise `Float64Array`; at large arrays the AssemblyScript binary accelerates the kernel.
- The assembly binary only loads after `await loadWasm()`; without it the example keeps its JavaScript path.
- The result is in `[-1, 2]` for real inputs: `erfc(-x) = 2 - erfc(x)`.

## Examples

### Basic Examples

```ts
erfc(0); // => 1
erfc(1); // => 0.15729920705028513
erfc(new Complex(0, 1)); // Complex(1, -1.6504257587975428)
erfc(new Float64Array([0, 1])); // => [1, 0.15729920705028513]
```

### Special Values

```ts
erfc(Number.POSITIVE_INFINITY); // => 0
```

## See Also

[`erfi`](erfi.md) is the imaginary error function; [`erfinv`](erfinv.md) and [`erfcinv`](erfcinv.md) invert it; [`erfcx`](erfcx.md) scales it; [`wofz`](wofz.md) computes the Faddeeva function.
