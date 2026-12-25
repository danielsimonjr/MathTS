# coefficientList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/polynomial-cas.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/polynomial-cas.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
coefficientList(coeffs: number[]): number[]
coefficientList(a: VectorMatrix): OutputMatrix
```

**See Also:** [`apart`](../a-1/apart.md) · [`cancel`](../c-1/cancel.md) · [`degree`](../d-1/degree.md) · [`discriminant`](../d-1/discriminant.md) · [`factor`](../f-1/factor.md) · [`polyadd`](../p-2/polyadd.md) · [`polyder`](../p-2/polyder.md) · [`polymul`](../p-2/polymul.md)
<!-- END GENERATED -->

Coefficient list of a polynomial, trimmed of high-end zeros.

## Details

- [`coeffs`](../../cas/c-1/coeffs.md) — Coefficient array (index = power).
- The result keeps at least one coefficient.

## Examples

### Basic Examples

```ts
coefficientList([2, 3, 0, 0]); // => [2, 3]
```

## See Also

[[`degree`](../d-1/degree.md)](../d-1/degree.md) reports the polynomial degree.
