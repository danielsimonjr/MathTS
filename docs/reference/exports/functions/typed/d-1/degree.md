# degree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/polynomial-cas.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/polynomial-cas.ts)

**Surfaces:** functions export

**Usage**

```ts
degree(coeffs: ScientificVector): number
```

**See Also:** [`apart`](../a-1/apart.md) · [`cancel`](../c-1/cancel.md) · [`coefficientList`](../c-3/coefficientList.md) · [`discriminant`](discriminant.md) · [`factor`](../f-1/factor.md) · [`polyadd`](../p-2/polyadd.md) · [`polyder`](../p-2/polyder.md) · [`polymul`](../p-2/polymul.md)
<!-- END GENERATED -->

Degree of a polynomial given as a coefficient array; the zero polynomial has degree 0.

## Details

- [`coeffs`](../../cas/c-1/coeffs.md) — Coefficient array (index = power).
- Trailing zeros do not raise the degree: the zero array `[0]` reports degree 0.

## Examples

### Basic Examples

```ts
degree([1, 2, 3]); // => 2
degree([5]); // => 0
degree([0]); // => 0
```

## See Also

[`coefficientList`](../c-3/coefficientList.md) trims and returns the coefficients.
