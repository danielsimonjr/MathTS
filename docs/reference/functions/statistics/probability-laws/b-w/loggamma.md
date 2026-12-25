# loggamma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/error-beta-gamma.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/error-beta-gamma.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
loggamma(args_0: BigNumber): number | Complex
loggamma(args_0: Complex): Complex
loggamma(args_0: Fraction): number | Complex
loggamma(args_0: bigint): number
loggamma(args_0: number): number | Complex
loggamma(...args: unknown[]): number | Complex
```

**See Also:** [`beta`](beta.md) · [`betainc`](betainc.md) · [`betaincc`](betaincc.md) · [`digamma`](digamma.md) · [`erfc`](erfc.md) · [`erfi`](erfi.md) · [`gammaUpper`](gammaUpper.md) · [`gammainc`](gammainc.md)
<!-- END GENERATED -->

Principal-branch logarithm of the gamma function, `log(Gamma(z))`, matching SciPy's `loggamma` and `mpmath`.

## Details

- Unlike [`lgamma`](loggamma.md), which computes `log(abs(Gamma(x)))`, this returns the complex principal branch for negative non-integer real inputs and for `Complex` inputs, continuous from the upper half-plane.
- A positive `number`, `bigint` or `Fraction` input returns a `number`; poles at non-positive integers return `Infinity`.
- A `Complex` input returns a `Complex` on the principal sheet; `Re(z) < 0.5` uses Euler's reflection.
- A `BigNumber` input returns a number, `Complex`, or `Infinity` following the same branch rules.

## Examples

### Basic Examples

```ts
loggamma(1); // => 0
loggamma(2.5); // => 0.284682870473
loggamma(0.5); // => 0.5723649429247001
```

### Negative Non-Integer Argument

```ts
loggamma(-0.5).re; // => 1.2655121234846451
loggamma(-0.5).im; // => -3.141592653589793
```

### Poles

```ts
loggamma(-2); // => Infinity
```

## See Also

[`lgamma`](lgamma.md) returns `log(abs(Gamma(x)))` on the real line; [`wofz`](wofz.md) evaluates the Faddeeva function.
