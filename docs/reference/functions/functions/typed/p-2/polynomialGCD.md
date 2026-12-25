# polynomialGCD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/polynomial-cas.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/polynomial-cas.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
polynomialGCD(a: number[], b: number[]): number[]
polynomialGCD(a: VectorMatrix, b: number[] | VectorMatrix): OutputMatrix
polynomialGCD(a: number[], b: VectorMatrix): OutputMatrix
```

**See Also:** [`apart`](../a-1/apart.md) · [`cancel`](../c-1/cancel.md) · [`coefficientList`](../c-3/coefficientList.md) · [`degree`](../d-1/degree.md) · [`discriminant`](../d-1/discriminant.md) · [`factor`](../f-1/factor.md) · [`polyadd`](polyadd.md) · [`polyder`](polyder.md)
<!-- END GENERATED -->

Monic GCD of two polynomials; exact over the integers when every coefficient is a safe integer, floating-point Euclid otherwise.

## Details

- `a`, `b` — Polynomial coefficient arrays (index = power).
- The result is monic: the leading coefficient is 1.
- The exact integer path is a primitive pseudo-remainder sequence in `bigint`; floating-point Euclid cannot decide coprimality for high-degree inputs, and a spurious low-degree result can return there.

## Examples

### Basic Examples

```ts
polynomialGCD([-1, 0, 1], [-1, 1]); // => [-1, 1]
```

## See Also

[`polynomialLCM`](polynomialLCM.md) is `(a * b) / GCD`, [`polynomialQuotient`](polynomialQuotient.md) and [`polynomialRemainder`](polynomialRemainder.md) divide.
