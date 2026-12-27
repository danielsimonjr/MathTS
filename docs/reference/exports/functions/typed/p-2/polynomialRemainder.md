# polynomialRemainder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/polynomial-cas.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/polynomial-cas.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
polynomialRemainder(a: number[], b: number[]): number[]
polynomialRemainder(a: VectorMatrix, b: number[] | VectorMatrix): OutputMatrix
polynomialRemainder(a: number[], b: VectorMatrix): OutputMatrix
```

**See Also:** [`apart`](../a-1/apart.md) · [`cancel`](../c-1/cancel.md) · [`coefficientList`](../c-3/coefficientList.md) · [`degree`](../d-1/degree.md) · [`discriminant`](../d-1/discriminant.md) · [`factor`](../f-1/factor.md) · [`polyadd`](polyadd.md) · [`polyder`](polyder.md)
<!-- END GENERATED -->

Remainder of polynomial long division, of degree below the degree of the divisor.

## Details

- `a`, `b` — Dividend and divisor coefficient arrays (index = power).
- A zero divisor throws.

## Examples

### Basic Examples

```ts
polynomialRemainder([-1, 0, 1], [-1, 1]); // => [0]
```

## See Also

[`polynomialQuotient`](polynomialQuotient.md) gives the quotient of the same division.
