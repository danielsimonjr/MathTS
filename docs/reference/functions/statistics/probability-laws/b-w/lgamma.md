# lgamma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/error-beta-gamma.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/error-beta-gamma.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lgamma(args_0: BigNumber): BigNumber
lgamma(args_0: Complex): Complex
lgamma(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
lgamma(args_0: Fraction): number
lgamma(args_0: bigint): number
lgamma(args_0: number): number
lgamma(...args: unknown[]): number | BigNumber | Complex | Float64Array<ArrayBufferLike>
```

**See Also:** [`beta`](beta.md) · [`betainc`](betainc.md) · [`betaincc`](betaincc.md) · [`digamma`](digamma.md) · [`erfc`](erfc.md) · [`erfi`](erfi.md) · [`gammaUpper`](gammaUpper.md) · [`gammainc`](gammainc.md)
<!-- END GENERATED -->

Log-gamma function `lgamma(x) = log(abs(Gamma(x)))`.

## Details

- A `number` input returns a number within one ulp: the kernel runs double-double arithmetic and rounds once.
- A `bigint` input is read exactly, also beyond `2^53`, so `lgamma(2n ** 60n)` works; a pole (a non-positive integer) returns `Infinity`. The exact bigint path keeps the value at full precision, where the double `2^60` would lose the units of the argument.
- A `Fraction` input gives the number of its value; a `BigNumber` input gives the result at the precision of the input.
- Poles at non-positive integers return `+Infinity` for every number-like type.
- Negative non-integer inputs use the reflection formula, and a `Complex` input computes the principal branch of `log(Gamma(z))`.
- A `Float64Array` input returns an element-wise `Float64Array`; at 1,048,576 or more entries the AssemblyScript kernel takes over.

## Examples

### Basic Examples

```ts
lgamma(1); // => 0
lgamma(0.5); // => 0.5723649429247001
lgamma(10); // => 12.801827480081469
lgamma(100); // => 359.1342053695754
```

### Poles

```ts
lgamma(0); // => Infinity
lgamma(-1); // => Infinity
```

### Bigint Arguments

```ts
lgamma(2n ** 60n); // => 46795735914900000000
```

## See Also

[`loggamma`](loggamma.md) returns the principal branch instead of the absolute value; [`gammainc`](gammainc.md) and [`gammaUpper`](gammaUpper.md) integrate the gamma function; [`beta`](beta.md) is the beta function built from `Gamma`.
