# PolynomialMod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/polynomial-division.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/polynomial-division.ts)

**Surfaces:** functions export

**Usage**

```ts
PolynomialMod(p: string | number, m: string | number | bigint | readonly (string | number | bigint)[]): string
```

**See Also:** [`PolynomialExtendedGCD`](PolynomialExtendedGCD.md) · [`PolynomialQuotientRemainder`](PolynomialQuotientRemainder.md) · [`PolynomialReduce`](PolynomialReduce.md) · [`PolynomialReduction`](PolynomialReduction.md) · [`polynomialReduce`](polynomialReduce-2.md)
<!-- END GENERATED -->

Reduce a polynomial modulo an integer or polynomials.

## Details

- `PolynomialMod(p, m)` reduces the coefficients of `p` modulo an integer `m` (to `0 .. m-1`; it need not be prime, but must be coprime to the denominators) and subtracts polynomial moduli, times a polynomial, as long as their leading monomial divides a monomial.
- A polynomial whose leading coefficient holds a symbol never causes a division by that symbol.
- `m` is an integer, a polynomial, or a list of them.

## Examples

### Basic Examples

```ts
PolynomialMod('3*x^2 + 2*x + 1', 2); // => 'x^2 + 1'
PolynomialMod('x^2', 'a*x + 1'); // => 'x^2'
PolynomialMod('x^3 + 1', ['x^2 + 1', 5]); // => '4*x + 1'
```

## See Also

[`PolynomialQuotientRemainder`](PolynomialQuotientRemainder.md), [`PolynomialReduce`](PolynomialReduce.md), [`Factor`](../f-1/Factor.md).
