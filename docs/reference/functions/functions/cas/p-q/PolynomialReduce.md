# PolynomialReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/polynomial-division.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/polynomial-division.ts)

**Surfaces:** functions export

**Usage**

```ts
PolynomialReduce(p: string | number, polys: readonly (string | number)[], vars?: string | readonly string[], options: MonomialOrderOptions = {}): [string[], string]
```

**See Also:** [`PolynomialExtendedGCD`](PolynomialExtendedGCD.md) · [`PolynomialMod`](PolynomialMod.md) · [`PolynomialQuotientRemainder`](PolynomialQuotientRemainder.md) · [`PolynomialReduction`](PolynomialReduction.md) · [`polynomialReduce`](polynomialReduce-2.md)
<!-- END GENERATED -->

Divide a polynomial by a list of divisors.

## Details

- `PolynomialReduce(p, polys, vars?, options?)` returns `[quotients, remainder]` with `p = q_1*d_1 + ... + r`; `vars` defaults to all symbols by name; `options.monomialOrder` defaults to `'lex'` and `options.modulus` reduces over `GF(p)`.
- The MATLAB-style `polynomialReduce` differs in the default order (`'grevlex'`) and result shape `{ r, q }`.

## Examples

### Basic Examples

```ts
PolynomialReduce('x^2 + y^2', ['x - y', 'y + a'], ['x', 'y']); // => [['x + y', '2*y - 2*a'], '2*a^2']
```

## See Also

[`PolynomialReduction`](PolynomialReduction.md), [`GroebnerBasis`](../g-h/GroebnerBasis.md), `polynomialReduce.
