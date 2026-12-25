# PolynomialReduction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/polynomial-division.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/polynomial-division.ts)

**Surfaces:** functions export

**Usage**

```ts
PolynomialReduction(p: string | number, polys: readonly (string | number)[], vars?: string | readonly string[], options: MonomialOrderOptions = {}): string
```

**See Also:** [`PolynomialExtendedGCD`](PolynomialExtendedGCD.md) · [`PolynomialMod`](PolynomialMod.md) · [`PolynomialQuotientRemainder`](PolynomialQuotientRemainder.md) · [`PolynomialReduce`](PolynomialReduce.md) · [`polynomialReduce`](polynomialReduce-2.md)
<!-- END GENERATED -->

The remainder of a polynomial division by a list of divisors.

## Details

- `PolynomialReduction(p, polys, vars?, options?)` returns the reduced form of `p` modulo the divisors, with the `'lex'` order; it is the remainder part of `PolynomialReduce`.

## Examples

### Basic Examples

```ts
PolynomialReduction('x^3*y', ['x^2 - y', 'y^2 - 1'], ['x', 'y']); // => 'x'
```

## See Also

[`PolynomialReduce`](PolynomialReduce.md), [`GroebnerBasis`](../g-h/GroebnerBasis.md), [`PolynomialMod`](PolynomialMod.md).
