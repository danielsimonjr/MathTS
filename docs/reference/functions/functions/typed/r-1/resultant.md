# resultant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/polynomial-cas.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/polynomial-cas.ts)

**Surfaces:** functions export

**Usage**

```ts
resultant(p: ScientificVector, q: ScientificVector): f64
```

**See Also:** [`apart`](../a-1/apart.md) · [`cancel`](../c-1/cancel.md) · [`coefficientList`](../c-3/coefficientList.md) · [`degree`](../d-1/degree.md) · [`discriminant`](../d-1/discriminant.md) · [`factor`](../f-1/factor.md) · [`polyadd`](../p-2/polyadd.md) · [`polyder`](../p-2/polyder.md)
<!-- END GENERATED -->

Resultant of two polynomials: the determinant of their Sylvester matrix.

## Details

- `p`, `q` — Coefficient arrays (index = power).
- A nonzero resultant means the two polynomials share no common root.

## Examples

### Basic Examples

```ts
resultant([1, 0, 1], [1, 1]); // => 2
```

## See Also

[[`discriminant`](../d-1/discriminant.md)](../d-1/discriminant.md) is the special case against the derivative.
