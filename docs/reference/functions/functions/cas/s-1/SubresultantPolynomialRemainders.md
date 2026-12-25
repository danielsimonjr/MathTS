# SubresultantPolynomialRemainders

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/subresultants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/subresultants.ts)

**Surfaces:** functions export

**Usage**

```ts
SubresultantPolynomialRemainders(p: string | number, q: string | number, variable?: string): string[]
```

**See Also:** [`SubresultantPolynomials`](SubresultantPolynomials.md) · [`Subresultants`](Subresultants.md)
<!-- END GENERATED -->

The subresultant polynomial remainder sequence of two polynomials.

## Details

- `SubresultantPolynomialRemainders(p, q, variable?)` lists the two polynomials and then the nonzero subresultant polynomials of decreasing degree. Each one is, up to a factor without the variable, the remainder of the two elements before it, and the last one is the greatest common divisor in this sense.
- The second polynomial must not have a higher degree than the first.

## Examples

### Basic Examples

```ts
SubresultantPolynomialRemainders('x^3 - 1', 'x^2 - 1', 'x'); // => ['x^3 - 1', 'x^2 - 1', 'x - 1']
```

## See Also

[`Subresultants`](Subresultants.md), [`SubresultantPolynomials`](SubresultantPolynomials.md), [`PolynomialGCD`](../p-q/PolynomialGCD.md).
