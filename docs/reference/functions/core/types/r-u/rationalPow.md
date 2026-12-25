# rationalPow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/fraction/fraction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/fraction/fraction.ts)

**Surfaces:** package root

**Usage**

```ts
rationalPow(base: Fraction, exp: Fraction): Fraction | null
```

**See Also:** [`isFraction`](../g-l/isFraction.md)
<!-- END GENERATED -->

Exact `base^exp` as a `Fraction`, when the result is rational and real.

## Details

- An integer exponent uses exact bigint exponentiation, capped by an internal bit budget: a result that would exceed it returns `null` instead of an unbounded number.
- A fractional exponent `num/den` extracts exact nth roots: both the numerator and the denominator must have exact `den`-th roots, a negative base is allowed only for an odd `den`, and a negative exponent swaps the resulting fraction. Anything else — an irrational power such as `2^(1/2)`, a negative base under an even root — returns `null`.

## Examples

### Basic Examples

```ts
rationalPow(new Fraction(4n, 9n), new Fraction(1n, 2n)).numerator; // => 2n
rationalPow(new Fraction(4n, 9n), new Fraction(1n, 2n)).denominator; // => 3n
rationalPow(new Fraction(2n, 1n), new Fraction(1n, 2n)); // => null
```
