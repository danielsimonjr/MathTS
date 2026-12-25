# discriminant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/polynomial-cas.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/polynomial-cas.ts)

**Surfaces:** functions export

**Usage**

```ts
discriminant(coeffs: ScientificVector): f64
```

**See Also:** [`apart`](../a-1/apart.md) · [`cancel`](../c-1/cancel.md) · [`coefficientList`](../c-3/coefficientList.md) · [`degree`](degree.md) · [`factor`](../f-1/factor.md) · [`polyadd`](../p-2/polyadd.md) · [`polyder`](../p-2/polyder.md) · [`polymul`](../p-2/polymul.md)
<!-- END GENERATED -->

Discriminant of a polynomial given by its coefficients.

## Details

- [`coeffs`](../../cas/c-1/coeffs.md) — Coefficient array (index = power).
- For `ax^2 + bx + c` the value is `b^2 - 4ac`; cubic polynomials use the `18abcd - 4b^3d + b^2c^2 - 4ac^3 - 27a^2d^2` form.

## Examples

### Basic Examples

```ts
discriminant([2, 3, 1]); // => 1
```

## See Also

[[`resultant`](../r-1/resultant.md)](../r-1/resultant.md) of `p` and `p'` relates to the discriminant.
