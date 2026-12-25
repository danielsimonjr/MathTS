# polymul

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/polynomial-cas.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/polynomial-cas.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
polymul(a: number[], b: number[]): number[]
polymul(a: VectorMatrix, b: number[] | VectorMatrix): OutputMatrix
polymul(a: number[], b: VectorMatrix): OutputMatrix
```

**See Also:** [`apart`](../a-1/apart.md) · [`cancel`](../c-1/cancel.md) · [`coefficientList`](../c-3/coefficientList.md) · [`degree`](../d-1/degree.md) · [`discriminant`](../d-1/discriminant.md) · [`factor`](../f-1/factor.md) · [`polyadd`](polyadd.md) · [`polyder`](polyder.md)
<!-- END GENERATED -->

Multiply two polynomials in ascending power order; the result is the coefficient convolution.

## Details

- `a`, `b` — Coefficient arrays in ascending order, as `numpy.polynomial.polynomial.polymul`.
- Large inputs dispatch to the WASM kernel when the measured size policy allows; otherwise the JS kernel runs.

## Examples

### Basic Examples

```ts
polymul([1, 1], [1, 1]); // => [1, 2, 1]
```

## See Also

[[`polyadd`](polyadd.md)](polyadd.md) adds, [[`polyval`](../p-3/polyval.md)](../p-3/polyval.md) evaluates, [[`polyder`](polyder.md)](polyder.md) differentiates.
