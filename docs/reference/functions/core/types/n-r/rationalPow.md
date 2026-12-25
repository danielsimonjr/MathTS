# rationalPow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/fraction/fraction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/fraction/fraction.ts)

**Surfaces:** package root

**Usage**

```ts
rationalPow(base: Fraction, exp: Fraction): Fraction | null
```

<!-- END GENERATED -->

Exact rational powers of fractions.

## Details

- `rationalPow(base, exp)` computes `base^exp` exactly as a `Fraction` when the result is rational and real, and returns `null` otherwise.
- An integer exponent always computes exactly within the bit budget (`MAX_RATIONAL_POW_BITS`); a larger result returns `null` rather than rounding.
- A fractional exponent computes only when both the numerator and the denominator of `base` are exact `den`-th powers — `8^(2/3)` is exactly `4`.
- The power of a negative base stays real only for an odd root denominator: `(-8)^(2/3)` is exactly `4`, while an even root of a negative base returns `null`.
- An irrational power (such as `2^(1/2)`) returns `null`.

## Options

- None.

## Examples

### Basic Examples

```ts
rationalPow(new Fraction(8n), new Fraction(2n, 3n)).toNumber(); // => 4
rationalPow(new Fraction(2n), new Fraction(3n)).toNumber(); // => 8
```

### Properties & Relations

```ts
rationalPow(new Fraction(2n), new Fraction(1n, 2n)) === null; // => true
rationalPow(new Fraction(-8n), new Fraction(2n, 3n)).toNumber(); // => 4
```

## See Also

`Fraction.pow` is the integer-exponent method, and the [function reference](../../../../functions.md) lists the other exact-arithmetic exports.
