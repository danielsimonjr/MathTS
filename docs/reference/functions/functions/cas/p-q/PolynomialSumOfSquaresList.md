# PolynomialSumOfSquaresList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/sum-of-squares.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/sum-of-squares.ts)

**Surfaces:** functions export

**Usage**

```ts
PolynomialSumOfSquaresList(poly: string | number, vars?: string | readonly string[]): string[] | null
```

<!-- END GENERATED -->

Write a polynomial as a sum of squares of polynomials.

## Details

- `PolynomialSumOfSquaresList(poly, vars?)` returns polynomials whose squares add up to the polynomial exactly, `[]` for the zero polynomial, and `null` when the polynomial is not a sum of squares (it can still be non-negative everywhere, as the Motzkin polynomial shows).
- `vars` is optional when the polynomial holds one symbol; there must be no other symbol.
- Internals: a semidefinite program finds a positive semidefinite matrix over a monomial vector, rounded to rational numbers, and an exact LDL' factorization gives the squares.
- Throws a RangeError when the problem is too large, or too close to the boundary to be decided.

## Examples

### Basic Examples

```ts
PolynomialSumOfSquaresList('x^2 + 2*x*y + 3*y^2'); // => ['x + y', 'sqrt(2)*y']
PolynomialSumOfSquaresList('x^2 - 1'); // => null
```

## See Also

[`Discriminant`](../d-1/Discriminant.md), [`Resultant`](../r/Resultant.md), [`GroebnerBasis`](../g-h/GroebnerBasis.md).
