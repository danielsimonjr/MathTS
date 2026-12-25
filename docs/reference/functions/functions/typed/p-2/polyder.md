# polyder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/polynomial-cas.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/polynomial-cas.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
polyder(coeffs: readonly number[] | Float64Array, m?: number, scl?: number): number[]
polyder(coeffs: readonly number[] | Float64Array, options: PolyDerOptions): number[]
polyder(coeffs: VectorMatrix, m?: number, scl?: number): OutputMatrix
polyder(coeffs: VectorMatrix, options: PolyDerOptions): OutputMatrix
polyder(coeffs: readonly (readonly number[])[], mOrOptions?: number | PolyDerOptions, scl?: number, axis?: 0 | 1): number[][]
polyder(a: readonly number[] | Float64Array, b: readonly number[] | Float64Array, options?: { quotient?: false; order?: PolynomialOrder; }): number[]
polyder(a: readonly number[] | Float64Array | VectorMatrix, b: readonly number[] | Float64Array | VectorMatrix, options: { quotient: true; order?: PolynomialOrder; }): PolyDerQuotientResult
polyder(a: VectorMatrix, b: readonly number[] | Float64Array | VectorMatrix, options?: { quotient?: false; order?: PolynomialOrder; }): OutputMatrix
```

**See Also:** [`apart`](../a-1/apart.md) · [`cancel`](../c-1/cancel.md) · [`coefficientList`](../c-3/coefficientList.md) · [`degree`](../d-1/degree.md) · [`discriminant`](../d-1/discriminant.md) · [`factor`](../f-1/factor.md) · [`polyadd`](polyadd.md) · [`polymul`](polymul.md)
<!-- END GENERATED -->
