# PolynomialExtendedGCD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/polynomial-division.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/polynomial-division.ts)

**Surfaces:** functions export

**Usage**

```ts
PolynomialExtendedGCD(p: string | number, q: string | number, variable?: string, options: PolynomialModulusOption = {}): [string, [string, string]]
```

**See Also:** [`PolynomialMod`](PolynomialMod.md) · [`PolynomialQuotientRemainder`](PolynomialQuotientRemainder.md) · [`PolynomialReduce`](PolynomialReduce.md) · [`PolynomialReduction`](PolynomialReduction.md) · [`polynomialReduce`](polynomialReduce-2.md)
<!-- END GENERATED -->

The extended greatest common divisor of two polynomials.

## Details

- `PolynomialExtendedGCD(p, q, variable?, options?)` returns `[g, [a, b]]` with `g = a*p + b*q` the monic GCD.
- `variable` is optional when the polynomials hold one symbol; other symbols are parameters with rational coefficients.
- `options.modulus` is a prime number for coefficients in `GF(p)`.

## Examples

### Basic Examples

```ts
PolynomialExtendedGCD('x^2 + 1', 'x - 1', 'x'); // => ['1', ['1/2', '-x/2 - 1/2']]
```

## See Also

[`PolynomialGCD`](PolynomialGCD.md), [`PolynomialQuotientRemainder`](PolynomialQuotientRemainder.md), [`PolynomialMod`](PolynomialMod.md).
