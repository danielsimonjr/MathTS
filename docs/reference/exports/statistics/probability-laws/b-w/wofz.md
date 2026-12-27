# wofz

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/error-beta-gamma.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/error-beta-gamma.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
wofz(args_0: BigNumber): Complex
wofz(args_0: Complex): Complex
wofz(args_0: Fraction): Complex
wofz(args_0: bigint): Complex
wofz(args_0: number): Complex
wofz(...args: unknown[]): Complex
```

**See Also:** [`beta`](beta.md) · [`betainc`](betainc.md) · [`betaincc`](betaincc.md) · [`digamma`](digamma.md) · [`erfc`](erfc.md) · [`erfi`](erfi.md) · [`gammaUpper`](gammaUpper.md) · [`gammainc`](gammainc.md)
<!-- END GENERATED -->

Faddeeva function `w(z) = exp(-z^2) * erfc(-i*z)`.

## Details

- Every argument type gives a `Complex` result, matching SciPy's `wofz`.
- `wofz` carries the whole special-function family on the complex plane: the real and imaginary parts of `w(x)`, for real `x`, give the complex transforms of `erf`.
- A `number`, `bigint`, `Fraction` or `BigNumber` input is read as a real argument; a `Complex` input is taken as it stands.

## Examples

### Basic Examples

```ts
wofz(0).re; // => 1
wofz(0).im; // => 0
wofz(1).re; // => 0.36787944117144233
wofz(1).im; // => 0.6071577058413944
```

### Complex Argument

```ts
wofz(new Complex(1, 1)).re; // => 0.304744205257
wofz(new Complex(1, 1)).im; // => 0.208218938203
```

## See Also

[`erfc`](erfc.md) and [`erfi`](erfi.md) are the real and imaginary error functions the Faddeeva function unifies; [`loggamma`](loggamma.md) evaluates the other principal-branch complex special of this package.
