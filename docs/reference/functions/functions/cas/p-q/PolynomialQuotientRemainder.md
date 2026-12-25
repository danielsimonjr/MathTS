# PolynomialQuotientRemainder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/polynomial-division.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/polynomial-division.ts)

**Surfaces:** functions export

**Usage**

```ts
PolynomialQuotientRemainder(p: string | number, q: string | number, variable?: string, options: PolynomialModulusOption = {}): [string, string]
```

**See Also:** [`PolynomialExtendedGCD`](PolynomialExtendedGCD.md) · [`PolynomialMod`](PolynomialMod.md) · [`PolynomialReduce`](PolynomialReduce.md) · [`PolynomialReduction`](PolynomialReduction.md) · [`polynomialReduce`](polynomialReduce-2.md)
<!-- END GENERATED -->

Quotient and remainder of polynomial division.

## Details

- `PolynomialQuotientRemainder(p, q, variable?, options?)` returns `[quotient, remainder]` of the division; other symbols are parameters.
- `options.modulus` is a prime number for coefficients in `GF(p)`.
- `variable` is optional when the polynomials hold one symbol.

## Examples

### Basic Examples

```ts
PolynomialQuotientRemainder('x^3', 'x + a', 'x'); // => ['-a*x + a^2 + x^2', '-a^3']
```

## See Also

[`PolynomialGCD`](PolynomialGCD.md), [`PolynomialMod`](PolynomialMod.md), [`PolynomialReduce`](PolynomialReduce.md).
