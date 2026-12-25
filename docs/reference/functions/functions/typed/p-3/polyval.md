# polyval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/polynomial-cas.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/polynomial-cas.ts)

**Surfaces:** functions export

**Usage**

```ts
polyval(input: ScientificVector, x: f64, options?: PolyValOptions): f64
polyval(input: ScientificVector, x: Complex, options?: PolyValOptions): Complex
polyval(input: ScientificVector, x: readonly number[] | Float64Array, options?: PolyValOptions): number[]
polyval(input: ScientificVector, x: unknown, options?: PolyValOptions): f64 | Complex | number[] | unknown
polyval(input: ScientificVector, x: unknown, options?: PolyValOptions): f64 | Complex | number[] | unknown
```

**See Also:** [`apart`](../a-1/apart.md) · [`cancel`](../c-1/cancel.md) · [`coefficientList`](../c-3/coefficientList.md) · [`degree`](../d-1/degree.md) · [`discriminant`](../d-1/discriminant.md) · [`factor`](../f-1/factor.md) · [`polyadd`](../p-2/polyadd.md) · [`polyder`](../p-2/polyder.md)
<!-- END GENERATED -->

Evaluate a polynomial at scalars or arrays, reading coefficients in ascending or descending power order.

## Details

- [`coeffs`](../../cas/c-1/coeffs.md) — Polynomial coefficients (index = power) in **ascending** order by default; `{ order: 'descending' }` reads the MATLAB and legacy `numpy.polyval` convention.
- `x` — Number or array of evaluation points.
- The evaluation is Horner on the coefficient array; an array of points returns an array of values.

## Examples

### Basic Examples

```ts
polyval([1, 2, 3], 2); // => 17
polyval([1, 0, -1], [0, 3]); // => [1, -8]
polyval([3, 2, 1], 2, { order: 'descending' }); // => 17
```

## See Also

[[`polyadd`](../p-2/polyadd.md)](../p-2/polyadd.md), [[`polymul`](../p-2/polymul.md)](../p-2/polymul.md), [[`polyder`](../p-2/polyder.md)](../p-2/polyder.md) use the same ascending coefficient convention.
