# Subresultants

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/subresultants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/subresultants.ts)

**Surfaces:** functions export

**Usage**

```ts
Subresultants(p: string | number, q: string | number, variable?: string): string[]
```

**See Also:** [`SubresultantPolynomialRemainders`](SubresultantPolynomialRemainders.md) · [`SubresultantPolynomials`](SubresultantPolynomials.md)
<!-- END GENERATED -->

The principal subresultant coefficients of two polynomials.

## Details

- `Subresultants(p, q, variable?)` returns the principal subresultant coefficients: the first `k` are zero exactly when the polynomials have `k` common roots, counted with multiplicity, and the first is the resultant.
- The list has one entry per degree up to the smaller degree of the two polynomials.

## Examples

### Basic Examples

```ts
Subresultants('a*x^2 + b*x + c', '2*a*x + b', 'x'); // => ['4*a^2*c - a*b^2', '2*a']
```

## See Also

[`Resultant`](../r/Resultant.md), [`SubresultantPolynomials`](SubresultantPolynomials.md), [`Discriminant`](../d-1/Discriminant.md).
