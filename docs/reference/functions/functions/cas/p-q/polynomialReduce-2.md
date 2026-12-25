# polynomialReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/polynomial-division.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/polynomial-division.ts)

**Surfaces:** functions export

**Usage**

```ts
polynomialReduce(p: string | number, d: string | number | readonly (string | number)[], vars?: string | readonly string[], options: MonomialOrderOptions = {}): PolynomialReduceResult
```

**See Also:** [`PolynomialExtendedGCD`](PolynomialExtendedGCD.md) · [`PolynomialMod`](PolynomialMod.md) · [`PolynomialQuotientRemainder`](PolynomialQuotientRemainder.md) · [`PolynomialReduce`](PolynomialReduce.md) · [`PolynomialReduction`](PolynomialReduction.md)
<!-- END GENERATED -->

Reduce a polynomial by divisors (MATLAB form).

## Details

- `polynomialReduce(p, d, vars?, options?)` returns `{ r, q }` with `p = q_1*d_1 + ... + r`; the default monomial order is `'grevlex'`, unlike the `'lex'` of `PolynomialReduce`.

## Examples

### Basic Examples

```ts
polynomialReduce('x^2 + y^2', ['x - y', 'x + y'], ['x', 'y']); // => { r: '2*y^2', q: ['x + y', '0'] }
```

## See Also

[`PolynomialReduce`](PolynomialReduce.md), [`PolynomialReduction`](PolynomialReduction.md), `groebnerBasis.
