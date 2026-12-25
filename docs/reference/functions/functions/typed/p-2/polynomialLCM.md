# polynomialLCM

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/polynomial-cas.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/polynomial-cas.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
polynomialLCM(a: number[], b: number[]): number[]
polynomialLCM(a: VectorMatrix, b: number[] | VectorMatrix): OutputMatrix
polynomialLCM(a: number[], b: VectorMatrix): OutputMatrix
```

**See Also:** [`apart`](../a-1/apart.md) · [`cancel`](../c-1/cancel.md) · [`coefficientList`](../c-3/coefficientList.md) · [`degree`](../d-1/degree.md) · [`discriminant`](../d-1/discriminant.md) · [`factor`](../f-1/factor.md) · [`polyadd`](polyadd.md) · [`polyder`](polyder.md)
<!-- END GENERATED -->

Least common multiple of two polynomials: `LCM(a, b) = (a * b) / GCD(a, b)`, made monic.

## Details

- `a`, `b` — Polynomial coefficient arrays (index = power).
- The result is monic and trimmed.

## Examples

### Basic Examples

```ts
polynomialLCM([-1, 0, 1], [-1, 1]); // => [-1, 0, 1]
```

## See Also

[`polynomialGCD`](polynomialGCD.md) computes the divisor used here.
