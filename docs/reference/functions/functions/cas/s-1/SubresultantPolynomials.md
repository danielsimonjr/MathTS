# SubresultantPolynomials

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/subresultants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/subresultants.ts)

**Surfaces:** functions export

**Usage**

```ts
SubresultantPolynomials(p: string | number, q: string | number, variable?: string): string[]
```

**See Also:** [`SubresultantPolynomialRemainders`](SubresultantPolynomialRemainders.md) · [`Subresultants`](Subresultants.md)
<!-- END GENERATED -->

The subresultant polynomials of two polynomials.

## Details

- `SubresultantPolynomials(p, q, variable?)` returns one polynomial per degree from 0 to `deg q`; the element of index `j` has degree `j` at most and the `j`-th principal subresultant coefficient as its coefficient of `x^j`. The last element is `q` times a power of its leading coefficient.
- `q` must not have a higher degree than `p`.

## Examples

### Basic Examples

```ts
SubresultantPolynomials('x^3 - 1', 'x^2 - 1', 'x'); // => ['0', 'x - 1', 'x^2 - 1']
```

## See Also

[`Subresultants`](Subresultants.md), [`SubresultantPolynomialRemainders`](SubresultantPolynomialRemainders.md), [`Resultant`](../r/Resultant.md).
