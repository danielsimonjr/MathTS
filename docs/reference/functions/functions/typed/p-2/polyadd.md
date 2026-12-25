# polyadd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/polynomial-cas.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/polynomial-cas.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
polyadd(a: number[], b: number[]): number[]
polyadd(a: VectorMatrix, b: number[] | VectorMatrix): OutputMatrix
polyadd(a: number[], b: VectorMatrix): OutputMatrix
```

**See Also:** [`apart`](../a-1/apart.md) · [`cancel`](../c-1/cancel.md) · [`coefficientList`](../c-3/coefficientList.md) · [`degree`](../d-1/degree.md) · [`discriminant`](../d-1/discriminant.md) · [`factor`](../f-1/factor.md) · [`polyder`](polyder.md) · [`polymul`](polymul.md)
<!-- END GENERATED -->

Add two polynomials given as coefficient arrays in ascending power order.

## Details

- `a`, `b` — Coefficient arrays with the index the power: `a[0] + a[1]*x + ...`, as `numpy.polynomial.polynomial.polyadd`.
- The result is trimmed of high-end zeros but keeps at least one coefficient.

## Examples

### Basic Examples

```ts
polyadd([1, 2], [3, 4, 5]); // => [4, 6, 5]
```

## See Also

[[`polymul`](polymul.md)](polymul.md) multiplies with the same convention, [[`polyder`](polyder.md)](polyder.md) differentiates.
