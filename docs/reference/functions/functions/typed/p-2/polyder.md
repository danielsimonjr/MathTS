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
polyder(a: readonly number[] | Float64Array, b: VectorMatrix, options?: { quotient?: false; order?: PolynomialOrder; }): OutputMatrix
```

**See Also:** [`apart`](../a-1/apart.md) · [`cancel`](../c-1/cancel.md) · [`coefficientList`](../c-3/coefficientList.md) · [`degree`](../d-1/degree.md) · [`discriminant`](../d-1/discriminant.md) · [`factor`](../f-1/factor.md) · [`polyadd`](polyadd.md) · [`polymul`](polymul.md)
<!-- END GENERATED -->

Derivative of a polynomial in ascending power order, with optional order, scale, and product/quotient derivative forms.

## Details

- `c` — Coefficient array in ascending order, as `numpy.polynomial.polynomial.polyder`.
- `m`, `scl` — Differentiate `m` times (default 1) and scale each step by `scl`: `polyder(c, m, scl)`.
- `options` — `{ m, scl, axis, order }`; `order: 'descending'` reads the legacy `numpy.polyder` / MATLAB [`polyder`](polyder.md) convention.
- Two polynomial arguments give the derivative of the product; `{ quotient: true }` returns `{ numerator, denominator }` for the quotient rule.

## Examples

### Basic Examples

```ts
polyder([1, 2, 3]); // => [2, 6]
polyder([1, 2, 3, 4], 2, 3); // => [54, 216]
polyder([1, 1], [2, 3]); // => [5, 6]
```

## See Also

[`polyval`](../p-3/polyval.md) evaluates, [`polymul`](polymul.md) multiplies, [`polyder`](polyder.md) with two arguments differentiates a product.
