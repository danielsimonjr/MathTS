# erfi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/error-beta-gamma.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/error-beta-gamma.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
erfi(args_0: BigNumber): number
erfi(args_0: Complex): Complex
erfi(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
erfi(args_0: Fraction): number
erfi(args_0: bigint): number
erfi(args_0: number): number
erfi(...args: unknown[]): number | Complex | Float64Array<ArrayBufferLike>
```

**See Also:** [`beta`](beta.md) · [`betainc`](betainc.md) · [`betaincc`](betaincc.md) · [`digamma`](digamma.md) · [`erfc`](erfc.md) · [`gammaUpper`](gammaUpper.md) · [`gammainc`](gammainc.md) · [`gammaincc`](gammaincc.md)
<!-- END GENERATED -->

Imaginary error function `erfi(x) = -i * erf(i*x) = (2/sqrt(pi)) * Integral_x exp(t^2)/dt`.

## Details

- A `number`, `bigint`, `Fraction` or `BigNumber` input returns a `number`; a `Complex` input returns a `Complex`.
- A `Float64Array` input returns an element-wise `Float64Array`.
- `erfi` is odd, so `erfi(-x) = -erfi(x)`.

## Examples

### Basic Examples

```ts
erfi(0); // => 0
erfi(1); // => 1.6504257587975428
erfi(-1); // => -1.6504257587975428
```

### Relation to `erf`

```ts
erfi(new Complex(0, 1)).im; // => 0.8427007929497148
erf(new Complex(0, 1)).im; // => 1.6504257587975428
```

## See Also

[`erfc`](erfc.md) is the companion real transform; [`erfinv`](erfinv.md) inverts [`erf`](../../../functions/factories/d-h/erf.md); [`wofz`](wofz.md) evaluates the Faddeeva function that carries [`erfi`](erfi.md).
