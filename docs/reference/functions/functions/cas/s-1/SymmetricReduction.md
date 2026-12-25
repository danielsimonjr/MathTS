# SymmetricReduction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/symmetric-polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/symmetric-polynomials.ts)

**Surfaces:** functions export

**Usage**

```ts
SymmetricReduction(f: string | number, vars: readonly string[], names?: readonly string[]): [string, string]
```

**See Also:** [`SymmetricPolynomial`](SymmetricPolynomial.md)
<!-- END GENERATED -->

A polynomial as a symmetric part plus a remainder.

## Details

- `SymmetricReduction(poly, vars)` returns `[symmetric part, remainder]` where the symmetric part is a polynomial in the elementary symmetric functions and the remainder no longer contains any nonzero symmetric polynomial.

## Examples

### Basic Examples

```ts
SymmetricReduction('x^2 + y^2 + x*y', ['x', 'y']); // => ['(x + y)^2 - x*y', '0']
```

## See Also

[`SymmetricPolynomial`](SymmetricPolynomial.md), [`Collect`](../c-1/Collect.md), [`GroebnerBasis`](../g-h/GroebnerBasis.md).
